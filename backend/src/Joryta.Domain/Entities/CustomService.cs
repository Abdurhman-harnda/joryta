namespace Joryta.Domain.Entities;

public class CustomService
{
    public int Id { get; set; }
    public string ServiceNameAr { get; set; } = null!;
    public string ServiceSlug { get; set; } = null!;
    public string? DescriptionAr { get; set; }
    public decimal BasePrice { get; set; }
    public bool RequiresFileUpload { get; set; } = true;
    public int MaxFileSizeMb { get; set; } = 50;
    public bool IsActive { get; set; } = true;

    // Navigation Property
    public ICollection<ServiceOption> Options { get; set; } = new List<ServiceOption>();
}