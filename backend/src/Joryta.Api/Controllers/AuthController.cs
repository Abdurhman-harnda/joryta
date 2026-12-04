using System.Security.Claims;
using Joryta.Application.Common.Interfaces;
using Joryta.Application.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Joryta.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController : ControllerBase
{
    // Account lockout: 5 failed logins for the same identifier → blocked for 10 minutes (in-memory, per server instance)
    private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (int Fails, DateTime Until)> Fails = new();
    private static string Key(string? id) => (id ?? "").Trim().ToLowerInvariant();

    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register([FromBody] RegisterRequestDto dto, CancellationToken ct)
    {
        try
        {
            var response = await _authService.RegisterAsync(dto with { Role = null }, ct);
            return Ok(response);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginRequestDto dto, CancellationToken ct)
    {
        var key = Key(dto.EmailOrPhone);
        if (Fails.TryGetValue(key, out var f) && f.Fails >= 5 && f.Until > DateTime.UtcNow)
            return StatusCode(StatusCodes.Status429TooManyRequests, new { message = "محاولات دخول كثيرة، حاول بعد 10 دقائق أو استعد كلمة المرور." });
        try
        {
            var response = await _authService.LoginAsync(dto, ct);
            Fails.TryRemove(key, out _);
            return Ok(response);
        }
        catch (UnauthorizedAccessException ex)
        {
            Fails.AddOrUpdate(key, (1, DateTime.UtcNow.AddMinutes(10)), (_, o) => (o.Until > DateTime.UtcNow ? o.Fails + 1 : 1, DateTime.UtcNow.AddMinutes(10)));
            return Unauthorized(new { message = ex.Message });
        }
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> GetProfile(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
            return Unauthorized(new { message = "غير مصرح" });

        var profile = await _authService.GetUserProfileAsync(userId, ct);
        if (profile == null)
            return NotFound(new { message = "المستخدم غير موجود" });

        return Ok(profile);
    }
}