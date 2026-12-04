using System.Security.Cryptography;
using System.Text;
using Joryta.Api.Helpers;
using Joryta.Application.Common.Interfaces;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

/// Forgot / reset password by e-mail link. Needs SMTP (see GO_LIVE.md) and an e-mail on the account.
[ApiController]
[Route("api/v1/auth")]
public class PasswordResetController : ControllerBase
{
    private readonly JorytaDbContext _db;
    private readonly OrderMailer _mailer;
    private readonly InvoiceLinks _links;
    private readonly IPasswordHasher _hasher;
    public PasswordResetController(JorytaDbContext db, OrderMailer mailer, InvoiceLinks links, IPasswordHasher hasher)
    { _db = db; _mailer = mailer; _links = links; _hasher = hasher; }

    private static string Sha(string s) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s))).ToLowerInvariant();

    private string HashPassword(string password) => _hasher.HashPassword(password);

    [HttpPost("forgot")]
    public async Task<IActionResult> Forgot([FromBody] ForgotPasswordDto dto, CancellationToken ct)
    {
        var email = (dto.Email ?? "").Trim().ToLowerInvariant();
        const string ok = "إذا كان البريد مسجلاً سيصلك رابط إعادة التعيين خلال دقائق";
        if (email.Length < 5 || !email.Contains('@')) return Ok(new { message = ok });
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == email && u.IsActive, ct);
        if (user != null && _mailer.Enabled)
        {
            var raw = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)).Replace('+', '-').Replace('/', '_').TrimEnd('=');
            _db.Set<PasswordReset>().Add(new PasswordReset { UserId = user.Id, TokenHash = Sha(raw), ExpiresAt = DateTime.UtcNow.AddHours(1) });
            await _db.SaveChangesAsync(ct);
            _mailer.SendPasswordReset(user.Email!, user.FullName, $"{_links.SiteUrl}/reset-password?token={raw}");
        }
        return Ok(new { message = ok });   // same answer whether or not the account exists
    }

    [HttpPost("reset")]
    public async Task<IActionResult> Reset([FromBody] ResetPasswordDto dto, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(dto.Token))
            return BadRequest(new { message = "الرابط غير صالح أو منتهي، اطلب رابطاً جديداً" });
        var hash = Sha(dto.Token.Trim());
        var now = DateTime.UtcNow;
        var r = await _db.Set<PasswordReset>().FirstOrDefaultAsync(x => x.TokenHash == hash && !x.Used && x.ExpiresAt > now, ct);
        if (r == null) return BadRequest(new { message = "الرابط غير صالح أو منتهي، اطلب رابطاً جديداً" });
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == r.UserId, ct);
        if (user == null) return BadRequest(new { message = "الرابط غير صالح" });
        var pwError = Joryta.Application.Common.PasswordPolicy.Validate(dto.Password, user.FullName, user.Email, user.PhoneNumber);
        if (pwError != null) return BadRequest(new { message = pwError });
        user.PasswordHash = HashPassword(dto.Password!);
        user.UpdatedAt = DateTime.UtcNow;
        r.Used = true;
        await _db.SaveChangesAsync(ct);
        return Ok(new { message = "تم تغيير كلمة المرور، يمكنك تسجيل الدخول" });
    }
}
