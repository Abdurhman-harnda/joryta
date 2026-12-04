using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class CustomServiceConfiguration : IEntityTypeConfiguration<CustomService>
{
    public void Configure(EntityTypeBuilder<CustomService> builder)
    {
        builder.ToTable("custom_services");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).HasColumnName("id");
        builder.Property(s => s.ServiceNameAr).HasColumnName("service_name_ar").HasMaxLength(100).IsRequired();
        builder.Property(s => s.ServiceSlug).HasColumnName("service_slug").HasMaxLength(100).IsRequired();
        builder.Property(s => s.DescriptionAr).HasColumnName("description_ar");
        builder.Property(s => s.BasePrice).HasColumnName("base_price").HasColumnType("decimal(10,2)").IsRequired();
        builder.Property(s => s.RequiresFileUpload).HasColumnName("requires_file_upload").HasDefaultValue(true);
        builder.Property(s => s.MaxFileSizeMb).HasColumnName("max_file_size_mb").HasDefaultValue(50);
        builder.Property(s => s.IsActive).HasColumnName("is_active").HasDefaultValue(true);

        builder.HasMany(s => s.Options)
               .WithOne(o => o.CustomService)
               .HasForeignKey(o => o.ServiceId)
               .OnDelete(DeleteBehavior.Cascade);
    }
}

public class ServiceOptionConfiguration : IEntityTypeConfiguration<ServiceOption>
{
    public void Configure(EntityTypeBuilder<ServiceOption> builder)
    {
        builder.ToTable("service_options");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Id).HasColumnName("id");
        builder.Property(o => o.ServiceId).HasColumnName("service_id").IsRequired();
        builder.Property(o => o.OptionGroup).HasColumnName("option_group").HasMaxLength(50).IsRequired();
        builder.Property(o => o.OptionLabelAr).HasColumnName("option_label_ar").HasMaxLength(100).IsRequired();
        builder.Property(o => o.PriceModifier).HasColumnName("price_modifier").HasColumnType("decimal(10,2)").HasDefaultValue(0.00m);
        builder.Property(o => o.IsDefault).HasColumnName("is_default").HasDefaultValue(false);
    }
}