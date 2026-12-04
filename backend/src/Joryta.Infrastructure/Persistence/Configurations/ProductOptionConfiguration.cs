using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class ProductOptionConfiguration : IEntityTypeConfiguration<ProductOption>
{
    public void Configure(EntityTypeBuilder<ProductOption> b)
    {
        b.ToTable("product_options");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).HasColumnName("id").ValueGeneratedOnAdd();
        b.Property(x => x.ProductId).HasColumnName("product_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.GroupKey).HasColumnName("group_key").HasMaxLength(40).IsRequired();
        b.Property(x => x.GroupLabelAr).HasColumnName("group_label_ar").HasMaxLength(60).IsRequired();
        b.Property(x => x.SelectionType).HasColumnName("selection_type").HasMaxLength(10).IsRequired();
        b.Property(x => x.IsRequired).HasColumnName("is_required");
        b.Property(x => x.LabelAr).HasColumnName("label_ar").HasMaxLength(80).IsRequired();
        b.Property(x => x.PriceModifier).HasColumnName("price_modifier").HasColumnType("decimal(10,2)");
        b.Property(x => x.ImageUrl).HasColumnName("image_url").HasMaxLength(300);
        b.Property(x => x.IsDefault).HasColumnName("is_default");
        b.Property(x => x.DisplayOrder).HasColumnName("display_order");
        b.Property(x => x.IsActive).HasColumnName("is_active");
        b.HasIndex(x => x.ProductId);
    }
}

public class ServiceOptionImageConfiguration : IEntityTypeConfiguration<ServiceOptionImage>
{
    public void Configure(EntityTypeBuilder<ServiceOptionImage> b)
    {
        b.ToTable("service_option_images");
        b.HasKey(x => x.OptionId);
        b.Property(x => x.OptionId).HasColumnName("option_id").ValueGeneratedNever();
        b.Property(x => x.ImageUrl).HasColumnName("image_url").HasMaxLength(300).IsRequired();
    }
}
