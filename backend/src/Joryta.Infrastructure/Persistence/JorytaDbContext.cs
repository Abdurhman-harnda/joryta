using Joryta.Domain.Entities;
using Joryta.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Infrastructure.Persistence;

public class JorytaDbContext : DbContext
{
    public JorytaDbContext(DbContextOptions<JorytaDbContext> options) : base(options) { }

    // E-Commerce Catalog DbSets
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();

    // Custom Print Services DbSets
    public DbSet<CustomService> CustomServices => Set<CustomService>();
    public DbSet<ServiceOption> ServiceOptions => Set<ServiceOption>();

    // user and authentication DbSets
    public DbSet<User> Users => Set<User>();
    public DbSet<PrintOption> PrintOptions => Set<PrintOption>();
    // Order DbSets
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<OrderCustomItem> OrderCustomItems => Set<OrderCustomItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // 1. Auto-apply all EntityTypeConfiguration classes in this assembly
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(JorytaDbContext).Assembly);

        // 2. Orders Mapping
        modelBuilder.Entity<Order>(entity =>
        {
            entity.ToTable("orders");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").HasMaxLength(36);
            entity.Property(e => e.OrderNumber).HasColumnName("order_number").ValueGeneratedOnAdd();
            entity.Property(e => e.UserId).HasColumnName("user_id").HasMaxLength(36);
            entity.Property(e => e.AddressId).HasColumnName("address_id").HasMaxLength(36);
            entity.Property(e => e.Subtotal).HasColumnName("subtotal").HasColumnType("decimal(10,2)");
            entity.Property(e => e.ShippingFee).HasColumnName("shipping_fee").HasColumnType("decimal(10,2)");
            entity.Property(e => e.TotalAmount).HasColumnName("total_amount").HasColumnType("decimal(10,2)");
            entity.Property(e => e.PaymentMethod).HasColumnName("payment_method").HasMaxLength(30);
            entity.Property(e => e.PaymentReference).HasColumnName("payment_reference").HasMaxLength(100);
            entity.Property(e => e.CreatedAt).HasColumnName("created_at");
            entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");

            entity.Property(e => e.Status)
                .HasColumnName("status")
                .HasConversion(
                    v => ConvertToSnakeCase(v.ToString()),
                    v => Enum.Parse<OrderStatus>(ConvertToPascalCase(v))
                );

            entity.HasMany(e => e.StandardItems)
                  .WithOne()
                  .HasForeignKey(i => i.OrderId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(e => e.CustomItems)
                  .WithOne(c => c.Order)   // name the navigation, otherwise EF invents a second FK "OrderId1"
                  .HasForeignKey(c => c.OrderId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
        
        // 3. Order Items Mapping
        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.ToTable("order_items");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").HasMaxLength(36);
            entity.Property(e => e.OrderId).HasColumnName("order_id").HasMaxLength(36);
            entity.Property(e => e.ProductId).HasColumnName("product_id").HasMaxLength(36);
            entity.Property(e => e.Quantity).HasColumnName("quantity");
            entity.Property(e => e.UnitPrice).HasColumnName("unit_price").HasColumnType("decimal(10,2)");
            entity.Property(e => e.CustomNotes).HasColumnName("custom_notes");
        });

        // 4. Custom Print Order Items Mapping
        modelBuilder.Entity<OrderCustomItem>(entity =>
        {
            entity.ToTable("order_custom_items");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id").HasMaxLength(36);
            entity.Property(e => e.OrderId).HasColumnName("order_id").HasMaxLength(36);
            entity.Property(e => e.ServiceId).HasColumnName("service_id");
            entity.Property(e => e.UploadedFileUrl).HasColumnName("uploaded_file_url");
            entity.Property(e => e.DigitalProofUrl).HasColumnName("digital_proof_url");
            entity.Property(e => e.ProofApproved).HasColumnName("proof_approved");
            entity.Property(e => e.ProofApprovedAt).HasColumnName("proof_approved_at");
            entity.Property(e => e.SpecificationsJson).HasColumnName("specifications");
            entity.Property(e => e.UnitPrice).HasColumnName("unit_price").HasColumnType("decimal(10,2)");
            entity.Property(e => e.Quantity).HasColumnName("quantity");
        });


    }

    private static string ConvertToSnakeCase(string str) =>
        string.Concat(str.Select((x, i) => i > 0 && char.IsUpper(x) ? "_" + x : x.ToString())).ToLower();

    private static string ConvertToPascalCase(string str) =>
        string.Join("", str.Split('_').Select(s => char.ToUpper(s[0]) + s[1..]));
}