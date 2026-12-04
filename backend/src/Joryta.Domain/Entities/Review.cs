namespace Joryta.Domain.Entities;

// Customer product review. Shown publicly only after an admin approves it.
public class Review
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string ProductId { get; set; } = null!;
    public string UserId { get; set; } = null!;
    public int Rating { get; set; }                 // 1..5
    public string? Comment { get; set; }
    public bool IsApproved { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

// One-time password-reset token (only the SHA-256 hash is stored).
public class PasswordReset
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string UserId { get; set; } = null!;
    public string TokenHash { get; set; } = null!;
    public DateTime ExpiresAt { get; set; }
    public bool Used { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
