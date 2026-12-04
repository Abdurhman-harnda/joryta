namespace Joryta.Domain.Entities;

// Discount codes. UserId = null → public code; UserId set → private code for one customer ("temp customer" gift).
public class Coupon
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Code { get; set; } = null!;              // stored upper-case
    public string DiscountType { get; set; } = "percent";  // percent | fixed
    public decimal Value { get; set; }
    public decimal MinSubtotal { get; set; }
    public int? MaxUses { get; set; }
    public int UsedCount { get; set; }
    public string? UserId { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public bool IsActive { get; set; } = true;
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class CouponRedemption
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string CouponId { get; set; } = null!;
    public string UserId { get; set; } = null!;
    public string OrderId { get; set; } = null!;
    public decimal Amount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
