using System.Security.Claims;
using Joryta.Api.Helpers;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/coupons")]
public class CouponsController : ControllerBase
{
    private readonly JorytaDbContext _db;
    public CouponsController(JorytaDbContext db) => _db = db;
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";

    [HttpPost("validate")]
    public async Task<ActionResult<CouponCheckDto>> Validate([FromBody] ValidateCouponDto dto, CancellationToken ct)
    {
        var (c, discount, err) = await CouponRules.EvaluateAsync(_db, dto.Code, UserId, dto.Subtotal, ct);
        return Ok(c == null ? new CouponCheckDto(false, 0, err) : new CouponCheckDto(true, discount, null));
    }

    // Coupons given privately to the signed-in customer (shown in their account)
    [HttpGet("mine")]
    public async Task<ActionResult<List<AdminCouponDto>>> Mine(CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var list = await _db.Set<Coupon>().AsNoTracking()
            .Where(c => c.UserId == UserId && c.IsActive && (c.ExpiresAt == null || c.ExpiresAt > now))
            .OrderByDescending(c => c.CreatedAt).ToListAsync(ct);
        var used = await _db.Set<CouponRedemption>().AsNoTracking().Where(r => r.UserId == UserId).Select(r => r.CouponId).ToListAsync(ct);
        return Ok(list.Where(c => !used.Contains(c.Id) && (c.MaxUses == null || c.UsedCount < c.MaxUses))
            .Select(c => ToDto(c, null, null)).ToList());
    }

    // ───────── Admin ─────────
    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("admin")]
    public async Task<ActionResult<List<AdminCouponDto>>> All(CancellationToken ct)
    {
        var list = await _db.Set<Coupon>().AsNoTracking().OrderByDescending(c => c.CreatedAt).Take(300).ToListAsync(ct);
        var uids = list.Where(c => c.UserId != null).Select(c => c.UserId!).Distinct().ToList();
        var users = await _db.Set<User>().AsNoTracking().Where(u => uids.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);
        return Ok(list.Select(c => ToDto(c,
            c.UserId != null && users.TryGetValue(c.UserId, out var u) ? u.FullName : null,
            c.UserId != null && users.TryGetValue(c.UserId, out var u2) ? u2.PhoneNumber : null)).ToList());
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPost("admin")]
    public async Task<IActionResult> Create([FromBody] UpsertCouponDto dto, CancellationToken ct)
    {
        var err = await Check(dto, null, ct);
        if (err != null) return BadRequest(new { message = err });
        var c = new Coupon();
        Apply(c, dto);
        _db.Set<Coupon>().Add(c);
        await _db.SaveChangesAsync(ct);
        return Ok(new { id = c.Id, code = c.Code });
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPut("admin/{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpsertCouponDto dto, CancellationToken ct)
    {
        var c = await _db.Set<Coupon>().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c == null) return NotFound(new { message = "الكود غير موجود." });
        var err = await Check(dto, id, ct);
        if (err != null) return BadRequest(new { message = err });
        Apply(c, dto);
        await _db.SaveChangesAsync(ct);
        return Ok(new { id = c.Id });
    }

    private async Task<string?> Check(UpsertCouponDto d, string? selfId, CancellationToken ct)
    {
        var code = d.Code?.Trim().ToUpperInvariant() ?? "";
        if (code.Length < 3 || code.Length > 40 || !code.All(ch => char.IsLetterOrDigit(ch) || ch == '-' || ch == '_'))
            return "الكود حروف إنجليزية وأرقام فقط (3 – 40).";
        if (d.DiscountType is not ("percent" or "fixed")) return "نوع الخصم غير صالح.";
        if (d.Value <= 0) return "قيمة الخصم يجب أن تكون أكبر من صفر.";
        if (d.DiscountType == "percent" && d.Value > 100) return "النسبة لا تتجاوز 100%.";
        if (d.MinSubtotal < 0 || d.MaxUses is <= 0) return "قيم غير صالحة.";
        if (!string.IsNullOrWhiteSpace(d.UserId) && !await _db.Set<User>().AnyAsync(u => u.Id == d.UserId, ct)) return "العميل غير موجود.";
        if (await _db.Set<Coupon>().AnyAsync(x => x.Code == code && x.Id != selfId, ct)) return "هذا الكود مستخدم مسبقاً.";
        return null;
    }

    private static void Apply(Coupon c, UpsertCouponDto d)
    {
        c.Code = d.Code.Trim().ToUpperInvariant();
        c.DiscountType = d.DiscountType; c.Value = d.Value; c.MinSubtotal = d.MinSubtotal; c.MaxUses = d.MaxUses;
        c.UserId = string.IsNullOrWhiteSpace(d.UserId) ? null : d.UserId;
        c.ExpiresAt = d.ExpiresAt?.ToUniversalTime(); c.IsActive = d.IsActive;
        c.Note = string.IsNullOrWhiteSpace(d.Note) ? null : d.Note.Trim()[..Math.Min(200, d.Note.Trim().Length)];
    }

    internal static AdminCouponDto ToDto(Coupon c, string? name, string? phone) => new(
        c.Id, c.Code, c.DiscountType, c.Value, c.MinSubtotal, c.MaxUses, c.UsedCount, c.UserId, name, phone,
        c.ExpiresAt, c.IsActive, c.Note, c.CreatedAt);
}
