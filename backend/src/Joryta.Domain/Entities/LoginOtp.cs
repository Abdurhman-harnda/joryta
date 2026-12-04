namespace Joryta.Domain.Entities;

// One-time login code sent by e-mail or SMS. Only an HMAC of the code is stored.
public class LoginOtp
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string UserId { get; set; } = null!;
    public string Identifier { get; set; } = null!;   // normalised e-mail or phone the customer typed
    public string Channel { get; set; } = "email";    // email | sms
    public string CodeHash { get; set; } = null!;
    public int Attempts { get; set; }
    public bool Used { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
