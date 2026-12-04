using Joryta.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Joryta.Infrastructure.Persistence.Configurations;

public class ProjectRequestConfiguration : IEntityTypeConfiguration<ProjectRequest>
{
    public void Configure(EntityTypeBuilder<ProjectRequest> b)
    {
        b.ToTable("project_requests");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).HasColumnName("id").HasMaxLength(36);
        b.Property(x => x.UserId).HasColumnName("user_id").HasMaxLength(36).IsRequired();
        b.Property(x => x.RequestType).HasColumnName("request_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(150).IsRequired();
        b.Property(x => x.Details).HasColumnName("details").IsRequired();
        b.Property(x => x.Deadline).HasColumnName("deadline").HasColumnType("date");
        b.Property(x => x.FileUrl).HasColumnName("file_url");
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();
        b.Property(x => x.QuotedPrice).HasColumnName("quoted_price").HasColumnType("decimal(10,2)");
        b.Property(x => x.AdminNote).HasColumnName("admin_note");
        b.Property(x => x.CreatedAt).HasColumnName("created_at");
        b.Property(x => x.UpdatedAt).HasColumnName("updated_at");
        b.HasIndex(x => x.UserId);
        b.HasIndex(x => x.Status);
    }
}
