using Joryta.Application.Common.Interfaces;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Infrastructure.Services;

public class AuthService : IAuthService
{
    private static readonly string DummyHash = new Joryta.Infrastructure.Security.PasswordHasher().HashPassword("dummy-password");
    private readonly JorytaDbContext _db;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;

    public AuthService(
        JorytaDbContext db,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.FullName) || request.FullName.Trim().Length > 100)
            throw new ArgumentException("الاسم مطلوب (حتى 100 حرف).");
        var pwError = Joryta.Application.Common.PasswordPolicy.Validate(request.Password, request.FullName, request.Email, request.Phone);
        if (pwError != null) throw new ArgumentException(pwError);
        if (!string.IsNullOrWhiteSpace(request.Email) && (request.Email.Length > 254 || !System.Net.Mail.MailAddress.TryCreate(request.Email.Trim(), out _)))
            throw new ArgumentException("البريد الإلكتروني غير صالح.");
        var normalizedPhone = NormalizeSaudiPhone(request.Phone ?? "");
        if (!System.Text.RegularExpressions.Regex.IsMatch(normalizedPhone, @"^\+9665\d{8}$"))
            throw new ArgumentException("رقم الجوال غير صالح (05xxxxxxxx).");

        var phoneExists = await _db.Users.AnyAsync(u => u.PhoneNumber == normalizedPhone, ct);
        if (phoneExists)
        {
            throw new InvalidOperationException("رقم الجوال مسجل بفعالية من قبل.");
        }

        if (!string.IsNullOrWhiteSpace(request.Email))
        {
            var normalizedEmail = request.Email.Trim().ToLower();
            var emailExists = await _db.Users.AnyAsync(u => u.Email != null && u.Email.ToLower() == normalizedEmail, ct);
            if (emailExists)
            {
                throw new InvalidOperationException("البريد الإلكتروني مسجل بالفعل.");
            }
        }

        var user = new User
        {
            Id = $"u-{Guid.NewGuid():N}",
            FullName = request.FullName.Trim(),
            PhoneNumber = normalizedPhone,
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLower(),
            PasswordHash = _passwordHasher.HashPassword(request.Password),
            Role = UserRoles.Customer,   // public registration can never create staff accounts
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        var (token, expiresAt) = _jwtTokenGenerator.GenerateToken(user);
        return new AuthResponseDto(token, expiresAt, MapToDto(user));
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequestDto request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.EmailOrPhone) || string.IsNullOrEmpty(request.Password) || request.Password.Length > 128)
            throw new UnauthorizedAccessException("بيانات الدخول غير صحيحة.");
        var input = request.EmailOrPhone.Trim();
        var normalizedInputPhone = NormalizeSaudiPhone(input);

        var user = await _db.Users.FirstOrDefaultAsync(u =>
            (u.Email != null && u.Email.ToLower() == input.ToLower()) ||
            u.PhoneNumber == input ||
            u.PhoneNumber == normalizedInputPhone, ct);

        if (user == null)
        {
            _passwordHasher.VerifyPassword(request.Password, DummyHash);   // same time as a real check → no account-existence timing leak
            throw new UnauthorizedAccessException("بيانات الدخول غير صحيحة.");
        }
        if (!_passwordHasher.VerifyPassword(request.Password, user.PasswordHash))
        {
            throw new UnauthorizedAccessException("بيانات الدخول غير صحيحة.");
        }

        if (!user.IsActive)
        {
            throw new UnauthorizedAccessException("هذا الحساب معطل حالياً.");
        }

        var (token, expiresAt) = _jwtTokenGenerator.GenerateToken(user);
        return new AuthResponseDto(token, expiresAt, MapToDto(user));
    }

    public async Task<UserDto?> GetUserProfileAsync(string userId, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user == null)
        {
            throw new KeyNotFoundException("المستخدم غير موجود.");
        }

        return MapToDto(user);
    }

    private static string NormalizeSaudiPhone(string phone)
    {
        var digits = new string(phone.Where(char.IsDigit).ToArray());
        if (digits.StartsWith("05") && digits.Length == 10)
        {
            return "+966" + digits[1..];
        }
        if (digits.StartsWith("9665") && digits.Length == 12)
        {
            return "+" + digits;
        }
        return phone.Trim();
    }

    private static UserDto MapToDto(User user) =>
        new(user.Id, user.FullName, user.Email, user.PhoneNumber, user.Role);
}