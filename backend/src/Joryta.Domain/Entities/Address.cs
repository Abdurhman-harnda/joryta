namespace Joryta.Domain.Entities;

public class Address
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string UserId { get; set; } = null!;
    public string City { get; set; } = null!;
    public string District { get; set; } = null!;
    public string StreetAddress { get; set; } = null!;
    public string? ShortAddress { get; set; }   // Saudi National Address short code, e.g. RRRD2929
    public bool IsDefault { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
