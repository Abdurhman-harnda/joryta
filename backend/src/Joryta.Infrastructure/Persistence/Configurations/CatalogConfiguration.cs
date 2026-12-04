using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.ToTable("categories");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).HasColumnName("id");
        builder.Property(c => c.NameAr).HasColumnName("name_ar").HasMaxLength(100).IsRequired();
        builder.Property(c => c.NameEn).HasColumnName("name_en").HasMaxLength(100).IsRequired();
        builder.Property(c => c.Slug).HasColumnName("slug").HasMaxLength(100).IsRequired();
        builder.Property(c => c.DisplayOrder).HasColumnName("display_order").HasDefaultValue(0);
        builder.Property(c => c.IsActive).HasColumnName("is_active").HasDefaultValue(true);
    }
}

public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable("products");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id").HasMaxLength(36);
        builder.Property(p => p.CategoryId).HasColumnName("category_id");
        builder.Property(p => p.TitleAr).HasColumnName("title_ar").HasMaxLength(150).IsRequired();
        builder.Property(p => p.TitleEn).HasColumnName("title_en").HasMaxLength(150);
        builder.Property(p => p.DescriptionAr).HasColumnName("description_ar");
        builder.Property(p => p.BasePrice).HasColumnName("base_price").HasColumnType("decimal(10,2)").IsRequired();
        builder.Property(p => p.MinOrderQuantity).HasColumnName("min_order_quantity").HasDefaultValue(1);
        builder.Property(p => p.StockQuantity).HasColumnName("stock_quantity").HasDefaultValue(100);
        builder.Property(p => p.IsFeatured).HasColumnName("is_featured").HasDefaultValue(false);
        builder.Property(p => p.IsActive).HasColumnName("is_active").HasDefaultValue(true);
        builder.Property(p => p.CreatedAt).HasColumnName("created_at");

        builder.HasOne(p => p.Category)
               .WithMany(c => c.Products)
               .HasForeignKey(p => p.CategoryId)
               .OnDelete(DeleteBehavior.SetNull);

        builder.HasMany(p => p.Images)
               .WithOne(i => i.Product)
               .HasForeignKey(i => i.ProductId)
               .OnDelete(DeleteBehavior.Cascade);
    }
}

public class ProductImageConfiguration : IEntityTypeConfiguration<ProductImage>
{
    public void Configure(EntityTypeBuilder<ProductImage> builder)
    {
        builder.ToTable("product_images");
        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).HasColumnName("id");
        builder.Property(i => i.ProductId).HasColumnName("product_id").HasMaxLength(36).IsRequired();
        builder.Property(i => i.ImageUrl).HasColumnName("image_url").IsRequired();
        builder.Property(i => i.DisplayOrder).HasColumnName("display_order").HasDefaultValue(0);
    }
}