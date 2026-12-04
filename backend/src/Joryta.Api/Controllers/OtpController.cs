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

/// Passwordless login with a 6-digit code sent by e-mail (always) or SMS (when an SMS provider is configured).
[ApiController]
[Route("api/v1/auth/otp")]
public class OtpController : ControllerBase
{
    private const int Ttl = 5, MaxAttempts = 5, PerHour = 6, ResendSeconds = 45;
    private readonly JorytaDbContext _db;
    private readonly OrderMailer _mail;
    private readonly SmsSender _sms;
    private readonly IJwtTokenGenerator _jwt;
    private readonly IConfiguration _cfg;
    private readonly IWebHostEnvironment _env;
    private readonly ILogger<OtpController> _log;

    public OtpController(JorytaDbContext db, OrderMailer mail, SmsSender sms, IJwtTokenGenerator jwt, IConfiguration cfg, IWebHostEnvironment env, ILogger<OtpController> log)
    { _db = db; _mail = mail; _sms = sms; _jwt = jwt; _cfg = cfg; _env = env; _log = log; }

    private static string NormalizeId(string id)
    {
        id = (id ?? "").Trim();
        if (id.Contains('@')) return id.ToLowerInvariant();
        var d = new string(id.Where(char.IsDigit).ToArray());
        if (d.StartsWith("05") && d.Length == 10) return "+966" + d[1..];
        if (d.StartsWith("9665") && d.Length == 12) return "+" + d;
        return id;
    }

    private string Hash(string identifier, string code)
    {
        var key = Encoding.UTF8.GetBytes((_cfg["JwtSettings:SecretKey"] ?? "") + "|otp");
        return Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes($"{identifier}:{code}"))).ToLowerInvariant();
    }

    [HttpPost("request")]
    public async Task<IActionResult> RequestCode([FromBody] OtpRequestDto dto, CancellationToken ct)
    {
        const string ok = "إذا كان الحساب موجوداً أرسلنا لك رمز الدخول (صالح 5 دقائق).";
        var id = NormalizeId(dto.Identifier);
        if (id.Length < 5 || id.Length > 254) return Ok(new { message = ok });

        var user = await _db.Users.FirstOrDefaultAsync(u => u.IsActive && ((u.Email != null && u.Email.ToLower() == id) || u.PhoneNumber == id), ct);
        if (user == null) return Ok(new { message = ok });

        // Throttle per account identifier (the per-IP limiter lives in Program.cs)
        var now = DateTime.UtcNow;
        var recent = await _db.Set<LoginOtp>().AsNoTracking().Where(o => o.Identifier == id && o.CreatedAt > now.AddHours(-1))
            .OrderByDescending(o => o.CreatedAt).Select(o => o.CreatedAt).ToListAsync(ct);
        if (recent.Count >= PerHour || (recent.Count > 0 && recent[0] > now.AddSeconds(-ResendSeconds))) return Ok(new { message = ok });

        var viaEmail = id.Contains('@');
        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
        _db.Set<LoginOtp>().Add(new LoginOtp
        {
            UserId = user.Id, Identifier = id, Channel = viaEmail ? "email" : "sms", CodeHash = Hash(id, code), ExpiresAt = now.AddMinutes(Ttl)
        });
        await _db.SaveChangesAsync(ct);

        if (viaEmail) _mail.SendOtp(user.Email!, user.FullName, code);
        else if (_sms.Enabled) _ = _sms.SendAsync(user.PhoneNumber, $"رمز الدخول إلى جوريتا: {code}\nصالح 5 دقائق. لا تشاركه مع أحد.");
        else if (!string.IsNullOrEmpty(user.Email)) _mail.SendOtp(user.Email, user.FullName, code);   // no SMS provider yet → fall back to the account e-mail
        if (_env.IsDevelopment()) _log.LogInformation("DEV OTP for {Id}: {Code}", id, code);
        return Ok(new { message = ok });
    }

    [HttpPost("verify")]
    public async Task<ActionResult<AuthResponseDto>> Verify([FromBody] OtpVerifyDto dto, CancellationToken ct)
    {
        var bad = new { message = "الرمز غير صحيح أو منتهي، اطلب رمزاً جديداً." };
        var id = NormalizeId(dto.Identifier);
        var code = new string((dto.Code ?? "").Where(char.IsDigit).ToArray());
        if (code.Length != 6) return BadRequest(bad);

        var now = DateTime.UtcNow;
        var otp = await _db.Set<LoginOtp>().Where(o => o.Identifier == id && !o.Used && o.ExpiresAt > now)
            .OrderByDescending(o => o.CreatedAt).FirstOrDefaultAsync(ct);
        if (otp == null) return BadRequest(bad);

        otp.Attempts++;
        var match = CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(otp.CodeHash), Encoding.UTF8.GetBytes(Hash(id, code)));
        if (!match)
        {
            if (otp.Attempts >= MaxAttempts) otp.Used = true;   // burn the code after too many wrong tries
            await _db.SaveChangesAsync(ct);
            return BadRequest(bad);
        }
        otp.Used = true;
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == otp.UserId && u.IsActive, ct);
        await _db.SaveChangesAsync(ct);
        if (user == null) return BadRequest(bad);

        var (token, expiresAt) = _jwt.GenerateToken(user);
        return Ok(new AuthResponseDto(token, expiresAt, new UserDto(user.Id, user.FullName, user.Email, user.PhoneNumber, user.Role)));
    }
}
