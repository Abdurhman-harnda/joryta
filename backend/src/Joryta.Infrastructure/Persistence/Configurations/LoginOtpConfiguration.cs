using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class LoginOtpConfiguration : IEntityTypeConfiguration<LoginOtp>
{
    public void Configure(EntityTypeBuilder<LoginOtp> b)
    {
        b.ToTable("login_otps");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).HasColumnName("id").HasMaxLength(36);
        b.Property(x => x.UserId).HasColumnName("user_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.Identifier).HasColumnName("identifier").HasMaxLength(254).IsRequired();
        b.Property(x => x.Channel).HasColumnName("channel").HasMaxLength(10).IsRequired();
        b.Property(x => x.CodeHash).HasColumnName("code_hash").HasMaxLength(64).IsRequired();
        b.Property(x => x.Attempts).HasColumnName("attempts");
        b.Property(x => x.Used).HasColumnName("used");
        b.Property(x => x.ExpiresAt).HasColumnName("expires_at");
        b.Property(x => x.CreatedAt).HasColumnName("created_at");
        b.HasIndex(x => new { x.Identifier, x.CreatedAt });
    }
}
