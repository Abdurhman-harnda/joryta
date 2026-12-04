using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using Joryta.Api.Helpers;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Domain.Enums;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/orders")]
public class OrdersController : ControllerBase
{
    private const string UploadsPrefix = "/api/v1/uploads/files/";
    private static readonly string[] PaymentMethods = { "cod", "bank_transfer", "mada", "visa" };
    private static readonly JsonSerializerOptions SpecJson = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    private readonly JorytaDbContext _db;
    private readonly TelegramNotifier _tg;
    private readonly OrderMailer _mail;
    private readonly InvoiceLinks _links;
    public OrdersController(JorytaDbContext db, TelegramNotifier tg, OrderMailer mail, InvoiceLinks links) { _db = db; _tg = tg; _mail = mail; _links = links; }

    private string? CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier);
    private bool IsStaff => User.IsInRole(UserRoles.Admin) || User.IsInRole(UserRoles.PrintOperator);

    private record Lookups(Dictionary<string, string> Addresses, Dictionary<string, string> Products, Dictionary<int, string> Services);

    [HttpPost]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderRequestDto request, CancellationToken ct)
    {
        var userId = CurrentUserId;
        if (string.IsNullOrEmpty(userId))
            return Unauthorized(new { message = "غير مصرح" });

        if (request.StandardItems.Count == 0 && request.CustomItems.Count == 0)
            return BadRequest(new { message = "يجب إضافة عنصر واحد على الأقل إلى الطلب." });

        if (string.IsNullOrWhiteSpace(request.AddressId) ||
            !await _db.Set<Address>().AnyAsync(a => a.Id == request.AddressId && a.UserId == userId, ct))
            return BadRequest(new { message = "يرجى اختيار عنوان توصيل صالح." });

        if (!PaymentMethods.Contains(request.PaymentMethod))
            return BadRequest(new { message = "طريقة الدفع غير مدعومة." });

        var order = new Order { UserId = userId, AddressId = request.AddressId, PaymentMethod = request.PaymentMethod };

        // ---- Standard items: price comes from the DB, never from the client ----
        var productIds = request.StandardItems.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products.Where(p => productIds.Contains(p.Id) && p.IsActive).ToDictionaryAsync(p => p.Id, ct);

        // the same product may appear twice only with a different option set (e.g. blue box + pink box)
        if (request.StandardItems.Select(i => i.ProductId + ":" + string.Join(",", (i.OptionIds ?? new List<int>()).Distinct().OrderBy(x => x))).Distinct().Count() != request.StandardItems.Count)
            return BadRequest(new { message = "المنتج مكرر في الطلب." });
        var allOptions = await _db.Set<ProductOption>().AsNoTracking().Where(o => productIds.Contains(o.ProductId) && o.IsActive).ToListAsync(ct);

        foreach (var item in request.StandardItems)
        {
            if (!products.TryGetValue(item.ProductId, out var product))
                return BadRequest(new { message = "منتج غير موجود أو غير متاح." });
            if (item.Quantity < product.MinOrderQuantity)
                return BadRequest(new { message = $"الحد الأدنى للكمية للمنتج «{product.TitleAr}» هو {product.MinOrderQuantity}." });
            if (item.Quantity > product.StockQuantity)
                return BadRequest(new { message = $"الكمية المطلوبة من «{product.TitleAr}» غير متوفرة." });

            var userNote = item.CustomNotes?.Trim();
            var productOptions = allOptions.Where(o => o.ProductId == product.Id).ToList();
            var (picked, summary, optErr) = ProductOptionRules.Resolve(productOptions, item.OptionIds);
            if (optErr != null) return BadRequest(new { message = optErr });
            if (userNote != null && userNote.Length > (picked.Count > 0 ? 250 : 500))
                return BadRequest(new { message = "الملاحظات طويلة جداً." });
            var notes = summary.Length == 0 ? userNote
                : string.IsNullOrEmpty(userNote) ? summary : $"{summary} | ملاحظة: {userNote}";
            if (notes != null && notes.Length > 500) notes = notes[..500];
            product.StockQuantity -= item.Quantity;   // reserve stock; restored if the order is cancelled

            order.StandardItems.Add(new OrderItem
            {
                ProductId = product.Id, Quantity = item.Quantity,
                UnitPrice = product.BasePrice + picked.Sum(o => o.PriceModifier), CustomNotes = notes
            });
        }

        // ---- Custom print items: base price + validated option modifiers ----
        var serviceIds = request.CustomItems.Select(c => c.ServiceId).Distinct().ToList();
        var services = await _db.CustomServices.Where(s => serviceIds.Contains(s.Id) && s.IsActive).ToDictionaryAsync(s => s.Id, ct);
        var options = await _db.ServiceOptions.Where(o => serviceIds.Contains(o.ServiceId)).ToListAsync(ct);

        foreach (var item in request.CustomItems)
        {
            if (!services.TryGetValue(item.ServiceId, out var service))
                return BadRequest(new { message = "خدمة الطباعة غير موجودة أو غير متاحة." });
            if (item.Quantity <= 0)
                return BadRequest(new { message = "الكمية يجب أن تكون أكبر من صفر." });
            if (service.RequiresFileUpload &&
                (string.IsNullOrWhiteSpace(item.UploadedFileUrl) || !item.UploadedFileUrl.StartsWith(UploadsPrefix)))
                return BadRequest(new { message = "ملف الطباعة مطلوب لهذه الخدمة." });
            if (!string.IsNullOrWhiteSpace(item.UploadedFileUrl) && !item.UploadedFileUrl.StartsWith(UploadsPrefix))
                return BadRequest(new { message = "رابط الملف غير صالح." });

            var ids = item.SelectedOptionIds.Distinct().ToList();
            var selected = options.Where(o => o.ServiceId == service.Id && ids.Contains(o.Id)).ToList();
            if (selected.Count != ids.Count)
                return BadRequest(new { message = "خيارات الطباعة المحددة غير صالحة لهذه الخدمة." });

            var spec = selected.GroupBy(o => o.OptionGroup)
                .ToDictionary(g => g.Key, g => string.Join(" + ", g.Select(o => o.OptionLabelAr)));
            if (service.ServiceSlug == "build-favor" &&
                (!selected.Any(o => o.OptionGroup == "packaging") || !selected.Any(o => o.OptionGroup == "gift_items")))
                return BadRequest(new { message = "اختر التغليف وهدية واحدة على الأقل لتوزيعتك." });
            var notes = item.Notes?.Trim();
            if (!string.IsNullOrEmpty(notes))
            {
                if (notes.Length > 400) return BadRequest(new { message = "نص التخصيص طويل جداً (400 حرف كحد أقصى)." });
                spec["notes"] = notes;
            }

            order.CustomItems.Add(new OrderCustomItem
            {
                Id = Guid.NewGuid().ToString(),
                ServiceId = service.Id,
                UploadedFileUrl = item.UploadedFileUrl,
                SpecificationsJson = JsonSerializer.Serialize(spec, SpecJson),
                UnitPrice = service.BasePrice + selected.Sum(o => o.PriceModifier),
                Quantity = item.Quantity
            });
        }

        var subtotal = order.StandardItems.Sum(i => i.UnitPrice * i.Quantity) + order.CustomItems.Sum(c => c.UnitPrice * c.Quantity);
        order.Id = Guid.NewGuid().ToString();
        decimal discount = 0m;
        Coupon? coupon = null;
        if (!string.IsNullOrWhiteSpace(request.CouponCode))
        {
            var (c, d, err) = await CouponRules.EvaluateAsync(_db, request.CouponCode, userId, subtotal, ct);
            if (c == null) return BadRequest(new { message = err });
            coupon = c; discount = d;
        }
        order.Subtotal = subtotal;
        order.ShippingFee = subtotal - discount >= 300m ? 0m : 25m;
        order.TotalAmount = subtotal - discount + order.ShippingFee;   // discount is derived: Subtotal + ShippingFee - TotalAmount
        order.Status = order.CustomItems.Count > 0 ? OrderStatus.PendingProofApproval : OrderStatus.PendingPayment;

        _db.Orders.Add(order);
        if (coupon != null)
        {
            coupon.UsedCount++;
            _db.Set<CouponRedemption>().Add(new CouponRedemption { CouponId = coupon.Id, UserId = userId, OrderId = order.Id, Amount = discount });
        }
        await _db.SaveChangesAsync(ct);

        try
        {
            var who = await _db.Set<User>().AsNoTracking().Where(u => u.Id == userId).Select(u => new { u.FullName, u.PhoneNumber, u.Email }).FirstOrDefaultAsync(ct);
            var lines = order.StandardItems.Select(i => $"{(products.TryGetValue(i.ProductId!, out var pr) ? pr.TitleAr : "منتج")} × {i.Quantity}" + (string.IsNullOrEmpty(i.CustomNotes) ? "" : $" — {i.CustomNotes}"))
                .Concat(order.CustomItems.Select(c => $"{(services.TryGetValue(c.ServiceId, out var sv) ? sv.ServiceNameAr : "طباعة")} × {c.Quantity} — {SpecText(c.SpecificationsJson)}"))
                .ToList();
            _tg.Send($"🛒 طلب جديد #{order.OrderNumber}\nالعميل: {who?.FullName} ({who?.PhoneNumber})\n{string.Join("\n", lines.Select(l => "• " + l))}\nالإجمالي: {order.TotalAmount:0.##} ريال\nالدفع: {order.PaymentMethod}"
                + (order.CustomItems.Count > 0 ? "\n⚠️ فيه عناصر طباعة تحتاج معاينة" : "") + (coupon != null ? $"\nكود الخصم: {coupon.Code}" : ""));
            _mail.SendOrder(who?.Email, who?.FullName ?? "", order.OrderNumber, lines, order.TotalAmount, _links.Url(order.Id), "وصلنا طلبك وبنبدأ فيه بإذن الله. هذي تفاصيله:");
        }
        catch { /* notifications must never fail the order */ }

        return CreatedAtAction(nameof(GetOrderById), new { id = order.Id }, new
        {
            orderId = order.Id, orderNumber = order.OrderNumber, totalAmount = order.TotalAmount, status = order.Status.ToString()
        });
    }

    [HttpGet("mine")]
    public async Task<ActionResult<List<OrderDto>>> GetMyOrders(CancellationToken ct)
    {
        var userId = CurrentUserId;
        if (string.IsNullOrEmpty(userId)) return Unauthorized(new { message = "غير مصرح" });

        var orders = await BaseQuery().Where(o => o.UserId == userId).OrderByDescending(o => o.CreatedAt).ToListAsync(ct);
        var lk = await LoadLookups(orders, ct);
        return Ok(orders.Select(o => ToDto(o, lk)).ToList());
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<OrderDto>> GetOrderById(string id, CancellationToken ct)
    {
        var order = await BaseQuery().FirstOrDefaultAsync(o => o.Id == id, ct);
        if (order == null || (order.UserId != CurrentUserId && !IsStaff))
            return NotFound(new { message = "الطلب غير موجود." });

        var lk = await LoadLookups(new[] { order }, ct);
        return Ok(ToDto(order, lk));
    }

    [HttpPost("{id}/cancel")]
    public async Task<IActionResult> CancelOrder(string id, CancellationToken ct)
    {
        var order = await _db.Orders.Include(o => o.StandardItems).FirstOrDefaultAsync(o => o.Id == id && o.UserId == CurrentUserId, ct);
        if (order == null) return NotFound(new { message = "الطلب غير موجود." });
        if (order.Status is not (OrderStatus.PendingPayment or OrderStatus.PendingProofApproval))
            return BadRequest(new { message = "لا يمكن إلغاء الطلب بعد بدء التجهيز. تواصل معنا عبر واتساب." });

        _db.Set<OrderLog>().Add(new OrderLog
        {
            OrderId = order.Id, PreviousStatus = order.Status.ToString(), NewStatus = OrderStatus.Cancelled.ToString(),
            ChangedByUserId = CurrentUserId
        });
        order.Status = OrderStatus.Cancelled;
        order.UpdatedAt = DateTime.UtcNow;
        await OrderStock.RestockAsync(_db, order, ct);
        await CouponRules.ReleaseAsync(_db, order.Id, ct);
        await _db.SaveChangesAsync(ct);
        _tg.Send($"❌ العميل ألغى الطلب #{order.OrderNumber}");
        return Ok(new { status = order.Status.ToString() });
    }

    private static string SpecText(string json)
    {
        try { return string.Join(" • ", JsonSerializer.Deserialize<Dictionary<string, string>>(json)!.Values); } catch { return ""; }
    }

    // ───── sharing: signed link that works without login ─────
    [HttpGet("{id}/share")]
    public async Task<ActionResult<ShareLinkDto>> Share(string id, CancellationToken ct)
    {
        var order = await _db.Orders.AsNoTracking().FirstOrDefaultAsync(o => o.Id == id, ct);
        if (order == null || (order.UserId != CurrentUserId && !IsStaff)) return NotFound(new { message = "الطلب غير موجود." });
        return Ok(new ShareLinkDto(_links.Token(id)));
    }

    [AllowAnonymous]
    [HttpGet("public/{id}/{token}")]
    public async Task<ActionResult<PublicInvoiceDto>> PublicInvoice(string id, string token, CancellationToken ct)
    {
        if (!_links.Verify(id, token)) return NotFound(new { message = "الرابط غير صالح." });
        var order = await BaseQuery().FirstOrDefaultAsync(o => o.Id == id, ct);
        if (order == null) return NotFound(new { message = "الطلب غير موجود." });
        var lk = await LoadLookups(new[] { order }, ct);
        var name = await _db.Set<User>().AsNoTracking().Where(u => u.Id == order.UserId).Select(u => u.FullName).FirstOrDefaultAsync(ct);
        return Ok(new PublicInvoiceDto(ToDto(order, lk), name));
    }

    private IQueryable<Order> BaseQuery() => _db.Orders.AsNoTracking().Include(o => o.StandardItems).Include(o => o.CustomItems);

    private async Task<Lookups> LoadLookups(IEnumerable<Order> orders, CancellationToken ct)
    {
        var list = orders.ToList();
        var addrIds = list.Select(o => o.AddressId).Where(x => !string.IsNullOrEmpty(x)).Distinct().ToList();
        var prodIds = list.SelectMany(o => o.StandardItems).Select(i => i.ProductId).Where(x => x != null).Distinct().ToList();
        var svcIds = list.SelectMany(o => o.CustomItems).Select(c => c.ServiceId).Distinct().ToList();

        var addresses = await _db.Set<Address>().AsNoTracking().Where(a => addrIds.Contains(a.Id))
            .ToDictionaryAsync(a => a.Id, a => $"{a.City} - {a.District} - {a.StreetAddress}" + (a.ShortAddress != null ? $" ({a.ShortAddress})" : ""), ct);
        var products = await _db.Products.AsNoTracking().Where(p => prodIds.Contains(p.Id)).ToDictionaryAsync(p => p.Id, p => p.TitleAr, ct);
        var services = await _db.CustomServices.AsNoTracking().Where(s => svcIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id, s => s.ServiceNameAr, ct);
        return new Lookups(addresses, products, services);
    }

    private static OrderDto ToDto(Order o, Lookups lk) => new(
        o.Id, o.OrderNumber, o.Status.ToString(), o.Subtotal, o.ShippingFee, o.TotalAmount, o.PaymentMethod, o.CreatedAt,
        o.AddressId != null && lk.Addresses.TryGetValue(o.AddressId, out var addr) ? addr : null,
        o.StandardItems.Select(i => new OrderStandardItemDto(
            i.Id, i.ProductId, i.ProductId != null && lk.Products.TryGetValue(i.ProductId, out var pn) ? pn : null,
            i.Quantity, i.UnitPrice, i.CustomNotes)).ToList(),
        o.CustomItems.Select(c => new OrderCustomItemDto(
            c.Id, c.ServiceId, lk.Services.TryGetValue(c.ServiceId, out var sn) ? sn : null,
            c.UploadedFileUrl, c.DigitalProofUrl, c.ProofApproved, c.ProofApprovedAt,
            c.SpecificationsJson, c.UnitPrice, c.Quantity)).ToList());
}
