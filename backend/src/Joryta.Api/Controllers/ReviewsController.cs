using System.Security.Claims;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Domain.Enums;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[ApiController]
public class ReviewsController : ControllerBase
{
    private readonly JorytaDbContext _db;
    public ReviewsController(JorytaDbContext db) => _db = db;
    private string? UserId => User.FindFirstValue(ClaimTypes.NameIdentifier);

    // "محمد العتيبي" -> "محمد ع."
    private static string Mask(string? full)
    {
        var parts = (full ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length == 0) return "عميل";
        return parts.Length == 1 ? parts[0] : $"{parts[0]} {parts[^1][0]}.";
    }

    private Task<bool> HasPurchased(string userId, string productId, CancellationToken ct) =>
        _db.Orders.AsNoTracking().AnyAsync(o => o.UserId == userId && o.Status != OrderStatus.Cancelled
            && o.StandardItems.Any(i => i.ProductId == productId), ct);

    [AllowAnonymous]
    [HttpGet("api/v1/products/{productId}/reviews")]
    public async Task<ActionResult<ReviewSummaryDto>> List(string productId, CancellationToken ct)
    {
        var rows = await _db.Set<Review>().AsNoTracking()
            .Where(r => r.ProductId == productId && r.IsApproved).OrderByDescending(r => r.CreatedAt).Take(50).ToListAsync(ct);
        var names = await _db.Users.AsNoTracking().Where(u => rows.Select(r => r.UserId).Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.FullName, ct);
        var stars = new int[5];
        foreach (var r in rows) stars[Math.Clamp(r.Rating, 1, 5) - 1]++;
        var avg = rows.Count == 0 ? 0 : Math.Round(rows.Average(r => r.Rating), 1);

        bool can = false, already = false;
        var uid = UserId;
        if (!string.IsNullOrEmpty(uid))
        {
            already = await _db.Set<Review>().AnyAsync(r => r.ProductId == productId && r.UserId == uid, ct);
            can = !already && await HasPurchased(uid, productId, ct);
        }
        return Ok(new ReviewSummaryDto(avg, rows.Count, stars,
            rows.Select(r => new ReviewDto(r.Id, Mask(names.GetValueOrDefault(r.UserId)), r.Rating, r.Comment, r.CreatedAt)).ToList(), can, already));
    }

    [Authorize]
    [HttpPost("api/v1/products/{productId}/reviews")]
    public async Task<IActionResult> Create(string productId, [FromBody] CreateReviewDto dto, CancellationToken ct)
    {
        var uid = UserId!;
        if (dto.Rating is < 1 or > 5) return BadRequest(new { message = "التقييم من 1 إلى 5" });
        var comment = dto.Comment?.Trim();
        if (comment is { Length: > 500 }) return BadRequest(new { message = "التعليق طويل (الحد 500 حرف)" });
        if (!await HasPurchased(uid, productId, ct)) return BadRequest(new { message = "يمكن التقييم بعد شراء المنتج فقط" });
        if (await _db.Set<Review>().AnyAsync(r => r.ProductId == productId && r.UserId == uid, ct))
            return Conflict(new { message = "سبق أن قيّمت هذا المنتج" });
        _db.Set<Review>().Add(new Review { ProductId = productId, UserId = uid, Rating = dto.Rating, Comment = string.IsNullOrEmpty(comment) ? null : comment });
        await _db.SaveChangesAsync(ct);
        return Ok(new { message = "شكراً! سيظهر تقييمك بعد المراجعة" });
    }

    // ---- admin moderation ----
    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("api/v1/admin/reviews")]
    public async Task<ActionResult<List<AdminReviewDto>>> Admin([FromQuery] bool pendingOnly = false, CancellationToken ct = default)
    {
        var q = _db.Set<Review>().AsNoTracking().AsQueryable();
        if (pendingOnly) q = q.Where(r => !r.IsApproved);
        var rows = await q.OrderBy(r => r.IsApproved).ThenByDescending(r => r.CreatedAt).Take(200).ToListAsync(ct);
        var pids = rows.Select(r => r.ProductId).Distinct().ToList();
        var uids = rows.Select(r => r.UserId).Distinct().ToList();
        var prods = await _db.Products.AsNoTracking().Where(p => pids.Contains(p.Id)).ToDictionaryAsync(p => p.Id, p => p.TitleAr, ct);
        var users = await _db.Users.AsNoTracking().Where(u => uids.Contains(u.Id)).ToDictionaryAsync(u => u.Id, u => u.FullName, ct);
        return Ok(rows.Select(r => new AdminReviewDto(r.Id, r.ProductId, prods.GetValueOrDefault(r.ProductId) ?? "—",
            users.GetValueOrDefault(r.UserId) ?? "—", r.Rating, r.Comment, r.IsApproved, r.CreatedAt)).ToList());
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPut("api/v1/admin/reviews/{id}/approve")]
    public async Task<IActionResult> Approve(string id, [FromQuery] bool approved = true, CancellationToken ct = default)
    {
        var r = await _db.Set<Review>().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (r == null) return NotFound();
        r.IsApproved = approved;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpDelete("api/v1/admin/reviews/{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken ct)
    {
        var r = await _db.Set<Review>().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (r == null) return NotFound();
        _db.Set<Review>().Remove(r);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
