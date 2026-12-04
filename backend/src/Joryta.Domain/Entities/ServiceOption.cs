namespace Joryta.Domain.Entities;

public class ServiceOption
{
    public int Id { get; set; }
    public int ServiceId { get; set; }
    public string OptionGroup { get; set; } = null!; // e.g. 'paper_type', 'folding', 'binding'
    public string OptionLabelAr { get; set; } = null!;
    public decimal PriceModifier { get; set; } = 0.00m;
    public bool IsDefault { get; set; } = false;

    // Navigation Property
    public CustomService CustomService { get; set; } = null!;
}