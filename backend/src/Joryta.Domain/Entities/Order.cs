using Joryta.Domain.Enums;

namespace Joryta.Domain.Entities;

public class Order
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public int OrderNumber { get; set; }
    public string UserId { get; set; } = null!;
    public string? AddressId { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.PendingPayment;
    public decimal Subtotal { get; set; }
    public decimal ShippingFee { get; set; }
    public decimal TotalAmount { get; set; }
    public string? PaymentMethod { get; set; }
    public string? PaymentReference { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<OrderItem> StandardItems { get; set; } = new List<OrderItem>();
    public ICollection<OrderCustomItem> CustomItems { get; set; } = new List<OrderCustomItem>();
}