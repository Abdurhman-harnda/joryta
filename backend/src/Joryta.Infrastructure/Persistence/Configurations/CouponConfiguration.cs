using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class CouponConfiguration : IEntityTypeConfiguration<Coupon>
{
    public void Configure(EntityTypeBuilder<Coupon> b)
    {
        b.ToTable("coupons");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).HasColumnName("id").HasMaxLength(36);
        b.Property(x => x.Code).HasColumnName("code").HasMaxLength(40).IsRequired();
        b.HasIndex(x => x.Code).IsUnique();
        b.Property(x => x.DiscountType).HasColumnName("discount_type").HasMaxLength(10).IsRequired();
        b.Property(x => x.Value).HasColumnName("value").HasColumnType("decimal(10,2)");
        b.Property(x => x.MinSubtotal).HasColumnName("min_subtotal").HasColumnType("decimal(10,2)");
        b.Property(x => x.MaxUses).HasColumnName("max_uses");
        b.Property(x => x.UsedCount).HasColumnName("used_count");
        b.Property(x => x.UserId).HasColumnName("user_id").HasMaxLength(36);
        b.Property(x => x.ExpiresAt).HasColumnName("expires_at");
        b.Property(x => x.IsActive).HasColumnName("is_active");
        b.Property(x => x.Note).HasColumnName("note").HasMaxLength(200);
        b.Property(x => x.CreatedAt).HasColumnName("created_at");
    }
}

public class CouponRedemptionConfiguration : IEntityTypeConfiguration<CouponRedemption>
{
    public void Configure(EntityTypeBuilder<CouponRedemption> b)
    {
        b.ToTable("coupon_redemptions");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).HasColumnName("id").HasMaxLength(36);
        b.Property(x => x.CouponId).HasColumnName("coupon_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.UserId).HasColumnName("user_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.OrderId).HasColumnName("order_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.Amount).HasColumnName("amount").HasColumnType("decimal(10,2)");
        b.Property(x => x.CreatedAt).HasColumnName("created_at");
        b.HasIndex(x => new { x.CouponId, x.UserId });
        b.HasIndex(x => x.OrderId);
    }
}
