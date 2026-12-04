using System.Security.Claims;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/requests")]
public class RequestsController : ControllerBase
{
    private static readonly string[] Types = { "project", "model", "other" };
    private static readonly string[] Statuses = { "pending", "quoted", "approved", "rejected", "in_progress", "completed", "cancelled" };
    private const string UploadsPrefix = "/api/v1/uploads/files/";

    private readonly JorytaDbContext _db;
    private readonly Joryta.Api.Helpers.TelegramNotifier _tg;
    public RequestsController(JorytaDbContext db, Joryta.Api.Helpers.TelegramNotifier tg) { _db = db; _tg = tg; }
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";

    private static ProjectRequestDto ToDto(ProjectRequest r) => new(
        r.Id, r.RequestType, r.Title, r.Details, r.Deadline, r.FileUrl, r.Status, r.QuotedPrice, r.AdminNote, r.CreatedAt, r.UpdatedAt);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateProjectRequestDto dto, CancellationToken ct)
    {
        if (UserId == "") return Unauthorized(new { message = "غير مصرح" });
        if (!Types.Contains(dto.RequestType)) return BadRequest(new { message = "نوع الطلب غير صالح." });
        var title = dto.Title?.Trim() ?? "";
        var details = dto.Details?.Trim() ?? "";
        if (title.Length < 3 || title.Length > 150) return BadRequest(new { message = "العنوان مطلوب (3 – 150 حرفاً)." });
        if (details.Length < 10 || details.Length > 4000) return BadRequest(new { message = "اكتب تفاصيل كافية عن الطلب (10 أحرف على الأقل)." });
        if (!string.IsNullOrWhiteSpace(dto.FileUrl) && !dto.FileUrl.StartsWith(UploadsPrefix))
            return BadRequest(new { message = "رابط الملف غير صالح." });

        var pending = await _db.Set<ProjectRequest>().CountAsync(r => r.UserId == UserId && r.Status == "pending", ct);
        if (pending >= 10) return BadRequest(new { message = "لديك عدد كبير من الطلبات قيد المراجعة. انتظر الرد عليها أولاً." });

        var r = new ProjectRequest
        {
            UserId = UserId, RequestType = dto.RequestType, Title = title, Details = details,
            Deadline = dto.Deadline?.Date, FileUrl = string.IsNullOrWhiteSpace(dto.FileUrl) ? null : dto.FileUrl
        };
        _db.Set<ProjectRequest>().Add(r);
        await _db.SaveChangesAsync(ct);
        _tg.Send($"📩 طلب خاص جديد ({r.RequestType})\n{r.Title}");
        return Ok(ToDto(r));
    }

    [HttpGet("mine")]
    public async Task<ActionResult<List<ProjectRequestDto>>> Mine(CancellationToken ct)
    {
        var list = await _db.Set<ProjectRequest>().AsNoTracking().Where(r => r.UserId == UserId)
            .OrderByDescending(r => r.CreatedAt).ToListAsync(ct);
        return Ok(list.Select(ToDto).ToList());
    }

    [HttpPost("{id}/cancel")]
    public async Task<IActionResult> Cancel(string id, CancellationToken ct)
    {
        var r = await _db.Set<ProjectRequest>().FirstOrDefaultAsync(x => x.Id == id && x.UserId == UserId, ct);
        if (r == null) return NotFound(new { message = "الطلب غير موجود." });
        if (r.Status is "in_progress" or "completed" or "cancelled")
            return BadRequest(new { message = "لا يمكن إلغاء هذا الطلب في حالته الحالية." });
        r.Status = "cancelled"; r.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(ToDto(r));
    }

    // ───────── staff ─────────
    [Authorize(Policy = "RequirePrintOperator")]
    [HttpGet("admin")]
    public async Task<ActionResult<List<AdminProjectRequestDto>>> All([FromQuery] string? status, CancellationToken ct)
    {
        var q = _db.Set<ProjectRequest>().AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(status)) q = q.Where(r => r.Status == status);
        var list = await q.OrderByDescending(r => r.CreatedAt).Take(300).ToListAsync(ct);
        var ids = list.Select(r => r.UserId).Distinct().ToList();
        var users = await _db.Set<User>().AsNoTracking().Where(u => ids.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => new { u.FullName, u.PhoneNumber }, ct);
        return Ok(list.Select(r => new AdminProjectRequestDto(
            r.Id, r.UserId, users.TryGetValue(r.UserId, out var u) ? u.FullName : null,
            users.TryGetValue(r.UserId, out var u2) ? u2.PhoneNumber : null,
            r.RequestType, r.Title, r.Details, r.Deadline, r.FileUrl, r.Status, r.QuotedPrice, r.AdminNote, r.CreatedAt, r.UpdatedAt)).ToList());
    }

    [Authorize(Policy = "RequirePrintOperator")]
    [HttpPut("admin/{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateProjectRequestDto dto, CancellationToken ct)
    {
        if (!Statuses.Contains(dto.Status)) return BadRequest(new { message = "حالة غير صالحة." });
        if (dto.QuotedPrice is < 0) return BadRequest(new { message = "السعر غير صالح." });
        var r = await _db.Set<ProjectRequest>().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (r == null) return NotFound(new { message = "الطلب غير موجود." });
        r.Status = dto.Status; r.QuotedPrice = dto.QuotedPrice;
        r.AdminNote = string.IsNullOrWhiteSpace(dto.AdminNote) ? null : dto.AdminNote.Trim();
        r.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(ToDto(r));
    }
}
