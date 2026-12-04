namespace Joryta.Domain.Entities;

public class Category
{
    public int Id { get; set; }
    public string NameAr { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public int DisplayOrder { get; set; } = 0;
    public bool IsActive { get; set; } = true;

    // Navigation Property
    public ICollection<Product> Products { get; set; } = new List<Product>();
}