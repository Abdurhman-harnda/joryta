using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class OrderLogConfiguration : IEntityTypeConfiguration<OrderLog>
{
    public void Configure(EntityTypeBuilder<OrderLog> builder)
    {
        builder.ToTable("order_logs");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Id).HasColumnName("id");
        builder.Property(l => l.OrderId).HasColumnName("order_id").HasMaxLength(36).IsRequired();
        builder.Property(l => l.PreviousStatus).HasColumnName("previous_status").HasMaxLength(50);
        builder.Property(l => l.NewStatus).HasColumnName("new_status").HasMaxLength(50).IsRequired();
        builder.Property(l => l.ChangedByUserId).HasColumnName("changed_by_user_id").HasMaxLength(36);
        builder.Property(l => l.Notes).HasColumnName("notes");
        builder.Property(l => l.CreatedAt).HasColumnName("created_at");

        builder.HasOne(l => l.Order)
               .WithMany()
               .HasForeignKey(l => l.OrderId)
               .OnDelete(DeleteBehavior.Cascade);
    }
}