namespace Joryta.Domain.Entities;

public class PrintOption
{
    public string Id { get; set; } = null!;
    public string Category { get; set; } = null!; // PaperSize, PaperType, BindingType, ColorMode
    public string NameAr { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public decimal AdditionalCost { get; set; } = 0.00m;
    public bool IsActive { get; set; } = true;
}

public static class PrintOptionCategories
{
    public const string PaperSize = "PaperSize";
    public const string PaperType = "PaperType";
    public const string BindingType = "BindingType";
    public const string ColorMode = "ColorMode";
}