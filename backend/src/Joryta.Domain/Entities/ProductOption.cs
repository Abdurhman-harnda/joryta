namespace Joryta.Domain.Entities;

// Choices a customer makes on a normal product page (box colour, wrap, gift pieces…). Admin-editable.
public class ProductOption
{
    public int Id { get; set; }
    public string ProductId { get; set; } = null!;
    public string GroupKey { get; set; } = null!;          // box_color | wrap | gifts …
    public string GroupLabelAr { get; set; } = null!;
    public string SelectionType { get; set; } = "single";  // single | multi
    public bool IsRequired { get; set; }
    public string LabelAr { get; set; } = null!;
    public decimal PriceModifier { get; set; }
    public string? ImageUrl { get; set; }
    public bool IsDefault { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

// Admin-uploaded picture for an option of a custom service (e.g. the favor builder), keyed by service_options.id
public class ServiceOptionImage
{
    public int OptionId { get; set; }
    public string ImageUrl { get; set; } = null!;
}
