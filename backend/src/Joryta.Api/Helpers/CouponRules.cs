using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Helpers;

public static class CouponRules
{
    /// Returns the coupon and the discount amount, or an Arabic error message.
    public static async Task<(Coupon? Coupon, decimal Discount, string? Error)> EvaluateAsync(
        JorytaDbContext db, string? rawCode, string userId, decimal subtotal, CancellationToken ct)
    {
        var code = rawCode?.Trim().ToUpperInvariant();
        if (string.IsNullOrEmpty(code)) return (null, 0m, "اكتب كود الخصم.");

        var c = await db.Set<Coupon>().FirstOrDefaultAsync(x => x.Code == code, ct);
        if (c == null || !c.IsActive) return (null, 0m, "كود الخصم غير صحيح.");
        if (c.ExpiresAt.HasValue && c.ExpiresAt.Value < DateTime.UtcNow) return (null, 0m, "انتهت صلاحية كود الخصم.");
        if (c.UserId != null && c.UserId != userId) return (null, 0m, "كود الخصم غير صحيح.");
        if (c.MaxUses.HasValue && c.UsedCount >= c.MaxUses.Value) return (null, 0m, "انتهت مرات استخدام هذا الكود.");
        if (subtotal < c.MinSubtotal) return (null, 0m, $"الكود يعمل للطلبات من {c.MinSubtotal:0.##} ريال فأكثر.");
        if (await db.Set<CouponRedemption>().AnyAsync(r => r.CouponId == c.Id && r.UserId == userId, ct))
            return (null, 0m, "استخدمت هذا الكود من قبل.");

        var discount = c.DiscountType == "percent" ? Math.Round(subtotal * c.Value / 100m, 2) : c.Value;
        discount = Math.Min(Math.Max(discount, 0m), subtotal);
        return (c, discount, null);
    }

    /// Frees the code again when an order is cancelled.
    public static async Task ReleaseAsync(JorytaDbContext db, string orderId, CancellationToken ct)
    {
        var reds = await db.Set<CouponRedemption>().Where(r => r.OrderId == orderId).ToListAsync(ct);
        foreach (var r in reds)
        {
            var c = await db.Set<Coupon>().FirstOrDefaultAsync(x => x.Id == r.CouponId, ct);
            if (c != null && c.UsedCount > 0) c.UsedCount--;
            db.Set<CouponRedemption>().Remove(r);
        }
    }
}
