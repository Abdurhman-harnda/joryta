namespace Joryta.Domain.Entities;

public class OrderLog
{
    public int Id { get; set; }
    public string OrderId { get; set; } = null!;
    public string? PreviousStatus { get; set; }
    public string NewStatus { get; set; } = null!;
    public string? ChangedByUserId { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Order? Order { get; set; }
}