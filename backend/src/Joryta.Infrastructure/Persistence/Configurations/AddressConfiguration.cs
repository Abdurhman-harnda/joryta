using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class AddressConfiguration : IEntityTypeConfiguration<Address>
{
    public void Configure(EntityTypeBuilder<Address> builder)
    {
        builder.ToTable("addresses");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id").HasMaxLength(36);
        builder.Property(a => a.UserId).HasColumnName("user_id").HasMaxLength(36).IsRequired();
        builder.Property(a => a.City).HasColumnName("city").HasMaxLength(50).IsRequired();
        builder.Property(a => a.District).HasColumnName("district").HasMaxLength(100).IsRequired();
        builder.Property(a => a.StreetAddress).HasColumnName("street_address").IsRequired();
        builder.Property(a => a.ShortAddress).HasColumnName("short_address").HasMaxLength(10);
        builder.Property(a => a.IsDefault).HasColumnName("is_default");
        builder.Property(a => a.CreatedAt).HasColumnName("created_at");
        builder.HasIndex(a => a.UserId);
    }
}
