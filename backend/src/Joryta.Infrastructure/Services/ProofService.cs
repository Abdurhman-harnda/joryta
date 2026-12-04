using Joryta.Application.Common.Interfaces;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Domain.Enums;
using Joryta.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Infrastructure.Services;

public class ProofService : IProofService
{
    private readonly JorytaDbContext _db;

    public ProofService(JorytaDbContext db)
    {
        _db = db;
    }

    public async Task<ProofStatusResponseDto> UploadDigitalProofAsync(UploadProofDto dto, CancellationToken ct = default)
    {
        var customItem = await _db.OrderCustomItems
            .Include(i => i.Order)
            .FirstOrDefaultAsync(i => i.Id == dto.OrderCustomItemId, ct)
            ?? throw new KeyNotFoundException("عنصر الطباعة المخصص غير موجود");

        var order = customItem.Order!;
        if (order.Status is OrderStatus.Cancelled or OrderStatus.Completed or OrderStatus.Shipped)
            throw new InvalidOperationException("لا يمكن رفع بروفة لطلب منتهي أو ملغي.");
        var oldStatus = order.Status.ToString();

        // Update item with proof URL
        customItem.DigitalProofUrl = dto.DigitalProofUrl;
        customItem.ProofApproved = false;
        customItem.ProofApprovedAt = null;

        // Transition order status to pending_proof_approval if needed
        if (order.Status != OrderStatus.PendingProofApproval)
        {
            order.Status = OrderStatus.PendingProofApproval;

            _db.Set<OrderLog>().Add(new OrderLog
            {
                OrderId = order.Id.ToString(),
                PreviousStatus = oldStatus.ToLowerInvariant(),
                NewStatus = "pending_proof_approval",
                ChangedByUserId = dto.AdminUserId,
                Notes = dto.Notes ?? "تم رفع البروفة الرقمية وتحديث حالة الطلب بانتظار موافقة العميل"
            });
        }

        await _db.SaveChangesAsync(ct);

        return MapToDto(customItem, order, "تم رفع البروفة الرقمية بنجاح إعلاناً لمراجعة العميل");
    }

    public async Task<ProofStatusResponseDto> ApproveProofAsync(ApproveProofDto dto, CancellationToken ct = default)
    {
        var customItem = await _db.OrderCustomItems
            .Include(i => i.Order)
            .FirstOrDefaultAsync(i => i.Id == dto.OrderCustomItemId, ct)
            ?? throw new KeyNotFoundException("عنصر الطباعة المخصص غير موجود");

        if (string.IsNullOrEmpty(customItem.DigitalProofUrl))
        {
            throw new InvalidOperationException("لا يمكن قبول الطلب قبل رفع البروفة الرقمية من الإدارة");
        }

        var order = customItem.Order!;

        if (order.UserId != dto.CustomerUserId)
        {
            throw new UnauthorizedAccessException("غير مصرح لك بالموافقة على بروفة هذا الطلب");
        }

        // Proofs can only be decided while the order is waiting for proof approval (not cancelled / already in production)
        if (order.Status != OrderStatus.PendingProofApproval)
            throw new InvalidOperationException("لا يمكن تعديل البروفة في الحالة الحالية للطلب.");

        // Mark item as approved
        customItem.ProofApproved = true;
        customItem.ProofApprovedAt = DateTime.UtcNow;

        // Check if ALL custom items in the order have been approved
        var allCustomItemsInOrder = await _db.OrderCustomItems
            .Where(i => i.OrderId == order.Id.ToString())
            .ToListAsync(ct);

        bool allApproved = allCustomItemsInOrder.All(i => i.Id == customItem.Id || i.ProofApproved);

        string message = "تم اعتماد البروفة لهذا العنصر بنجاح";

        if (allApproved)
        {
            var previousStatus = order.Status.ToString().ToLowerInvariant();
            order.Status = OrderStatus.InProduction;

            _db.Set<OrderLog>().Add(new OrderLog
            {
                OrderId = order.Id.ToString(),
                PreviousStatus = previousStatus,
                NewStatus = "in_production",
                ChangedByUserId = dto.CustomerUserId,
                Notes = "تم اعتماد كافة البروفات الرقمية بواسطة العميل وتحويل الطلب للتنفيذ والطباعة"
            });

            message = "تم اعتماد البروفة بنجاح، وتم تحويل الطلب كاملاً إلى مرحلة الطباعة والتجهيز (قيد التنفيذ)";
        }

        await _db.SaveChangesAsync(ct);

        return MapToDto(customItem, order, message);
    }

    public async Task<ProofStatusResponseDto> RejectProofAsync(RejectProofDto dto, CancellationToken ct = default)
    {
        var customItem = await _db.OrderCustomItems
            .Include(i => i.Order)
            .FirstOrDefaultAsync(i => i.Id == dto.OrderCustomItemId, ct)
            ?? throw new KeyNotFoundException("عنصر الطباعة المخصص غير موجود");

        var order = customItem.Order!;

        if (order.UserId != dto.CustomerUserId)
        {
            throw new UnauthorizedAccessException("غير مصرح لك بالاعتراض على بروفة هذا الطلب");
        }

        // Proofs can only be decided while the order is waiting for proof approval (not cancelled / already in production)
        if (order.Status != OrderStatus.PendingProofApproval)
            throw new InvalidOperationException("لا يمكن تعديل البروفة في الحالة الحالية للطلب.");

        customItem.ProofApproved = false;
        customItem.ProofApprovedAt = null;

        _db.Set<OrderLog>().Add(new OrderLog
        {
            OrderId = order.Id.ToString(),
            PreviousStatus = order.Status.ToString().ToLowerInvariant(),
            NewStatus = "pending_proof_approval",
            ChangedByUserId = dto.CustomerUserId,
            Notes = $"تم رفض البروفة الرقمية من قبل العميل. سبب الرفض: {(dto.RejectionReason ?? "").Trim()[..Math.Min(300, (dto.RejectionReason ?? "").Trim().Length)]}"
        });

        await _db.SaveChangesAsync(ct);

        return MapToDto(customItem, order, "تم تسجيل ملاحظاتك ورفض البروفة، سيقوم فريق الطباعة بإعادة التعديل");
    }

    public async Task<ProofStatusResponseDto?> GetProofStatusAsync(string customItemId, CancellationToken ct = default)
    {
        var customItem = await _db.OrderCustomItems
            .AsNoTracking()
            .Include(i => i.Order)
            .FirstOrDefaultAsync(i => i.Id == customItemId, ct);

        if (customItem == null) return null;

        return MapToDto(customItem, customItem.Order!, "تفاصيل حالة البروفة الرقمية");
    }

    private static ProofStatusResponseDto MapToDto(OrderCustomItem item, Order order, string message) =>
        new(
            OrderCustomItemId: item.Id,
            OrderId: order.Id.ToString(),
            OrderNumber: order.OrderNumber,
            UploadedFileUrl: item.UploadedFileUrl,
            DigitalProofUrl: item.DigitalProofUrl,
            ProofApproved: item.ProofApproved,
            ProofApprovedAt: item.ProofApprovedAt,
            OrderStatus: order.Status.ToString(),
            Message: message
        );
}