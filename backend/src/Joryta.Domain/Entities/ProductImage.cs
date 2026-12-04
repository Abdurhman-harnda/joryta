namespace Joryta.Domain.Entities;

public class ProductImage
{
    public int Id { get; set; }
    public string ProductId { get; set; } = null!;
    public string ImageUrl { get; set; } = null!;
    public int DisplayOrder { get; set; } = 0;

    // Navigation Property
    public Product Product { get; set; } = null!;
}