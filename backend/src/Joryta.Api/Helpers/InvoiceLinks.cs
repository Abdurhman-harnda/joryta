using System.Security.Cryptography;
using System.Text;

namespace Joryta.Api.Helpers;

/// Signed, unguessable invoice links: /i/{orderId}/{token} works without login so the customer can share it on WhatsApp.
public class InvoiceLinks
{
    private readonly byte[] _key;
    public string SiteUrl { get; }
    public InvoiceLinks(IConfiguration cfg)
    {
        _key = Encoding.UTF8.GetBytes((cfg["JwtSettings:SecretKey"] ?? "") + "|invoice");
        SiteUrl = (cfg["Frontend:SiteUrl"] ?? "http://localhost:3000").TrimEnd('/');
    }
    public string Token(string orderId)
    {
        using var h = new HMACSHA256(_key);
        return Convert.ToBase64String(h.ComputeHash(Encoding.UTF8.GetBytes(orderId))).Replace('+', '-').Replace('/', '_').TrimEnd('=')[..22];
    }
    public bool Verify(string orderId, string token) =>
        CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(Token(orderId)), Encoding.UTF8.GetBytes(token ?? ""));
    public string Url(string orderId) => $"{SiteUrl}/i/{orderId}/{Token(orderId)}";
}
