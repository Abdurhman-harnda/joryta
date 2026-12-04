namespace Joryta.Domain.Entities;

public class Product
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public int? CategoryId { get; set; }
    public string TitleAr { get; set; } = null!;
    public string? TitleEn { get; set; }
    public string? DescriptionAr { get; set; }
    public decimal BasePrice { get; set; }
    public int MinOrderQuantity { get; set; } = 1;
    public int StockQuantity { get; set; } = 100;
    public bool IsFeatured { get; set; } = false;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation Properties
    public Category? Category { get; set; }
    public ICollection<ProductImage> Images { get; set; } = new List<ProductImage>();
}