namespace Joryta.Domain.Entities;

public class OrderCustomItem
{
    public string Id { get; set; } = null!;
    public string OrderId { get; set; } = null!;
    public int ServiceId { get; set; }
    public string UploadedFileUrl { get; set; } = null!;
    public string? DigitalProofUrl { get; set; }
    public bool ProofApproved { get; set; }
    public DateTime? ProofApprovedAt { get; set; }
    public string SpecificationsJson { get; set; } = null!;
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }

    // Navigation Property (Fixes .Include(i => i.Order) errors)
    public Order? Order { get; set; }
}