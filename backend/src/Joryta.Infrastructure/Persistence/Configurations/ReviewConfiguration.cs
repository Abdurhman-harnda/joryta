using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class ReviewConfiguration : IEntityTypeConfiguration<Review>
{
    public void Configure(EntityTypeBuilder<Review> b)
    {
        b.ToTable("product_reviews");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).HasColumnName("id").HasMaxLength(36);
        b.Property(x => x.ProductId).HasColumnName("product_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.UserId).HasColumnName("user_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.Rating).HasColumnName("rating");
        b.Property(x => x.Comment).HasColumnName("comment").HasMaxLength(500);
        b.Property(x => x.IsApproved).HasColumnName("is_approved");
        b.Property(x => x.CreatedAt).HasColumnName("created_at");
        b.HasIndex(x => new { x.ProductId, x.UserId }).IsUnique();
    }
}

public class PasswordResetConfiguration : IEntityTypeConfiguration<PasswordReset>
{
    public void Configure(EntityTypeBuilder<PasswordReset> b)
    {
        b.ToTable("password_resets");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).HasColumnName("id").HasMaxLength(36);
        b.Property(x => x.UserId).HasColumnName("user_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.TokenHash).HasColumnName("token_hash").HasMaxLength(64).IsRequired();
        b.Property(x => x.ExpiresAt).HasColumnName("expires_at");
        b.Property(x => x.Used).HasColumnName("used");
        b.Property(x => x.CreatedAt).HasColumnName("created_at");
        b.HasIndex(x => x.TokenHash);
    }
}
