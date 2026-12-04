using System.Security.Claims;
using System.Text.RegularExpressions;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/addresses")]
public class AddressesController : ControllerBase
{
    private const int MaxPerUser = 10;
    private static readonly Regex ShortCode = new("^[A-Za-z]{4}[0-9]{4}$", RegexOptions.Compiled);
    private readonly JorytaDbContext _db;

    public AddressesController(JorytaDbContext db) => _db = db;

    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private static AddressDto ToDto(Address a) => new(a.Id, a.City, a.District, a.StreetAddress, a.ShortAddress, a.IsDefault);

    [HttpGet]
    public async Task<ActionResult<List<AddressDto>>> GetMine(CancellationToken ct)
    {
        var list = await _db.Set<Address>().AsNoTracking().Where(a => a.UserId == UserId)
            .OrderByDescending(a => a.IsDefault).ThenByDescending(a => a.CreatedAt).ToListAsync(ct);
        return Ok(list.Select(ToDto).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<AddressDto>> Create([FromBody] UpsertAddressDto dto, CancellationToken ct)
    {
        var error = Validate(dto);
        if (error != null) return BadRequest(new { message = error });

        var mine = await _db.Set<Address>().Where(a => a.UserId == UserId).ToListAsync(ct);
        if (mine.Count >= MaxPerUser) return BadRequest(new { message = $"الحد الأقصى {MaxPerUser} عناوين." });

        var makeDefault = dto.IsDefault || mine.Count == 0;
        if (makeDefault) foreach (var m in mine) m.IsDefault = false;

        var a = new Address { UserId = UserId, IsDefault = makeDefault };
        Apply(a, dto);
        _db.Set<Address>().Add(a);
        await _db.SaveChangesAsync(ct);
        return Ok(ToDto(a));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<AddressDto>> Update(string id, [FromBody] UpsertAddressDto dto, CancellationToken ct)
    {
        var error = Validate(dto);
        if (error != null) return BadRequest(new { message = error });

        var a = await _db.Set<Address>().FirstOrDefaultAsync(x => x.Id == id && x.UserId == UserId, ct);
        if (a == null) return NotFound(new { message = "العنوان غير موجود." });

        if (dto.IsDefault && !a.IsDefault)
            foreach (var m in await _db.Set<Address>().Where(x => x.UserId == UserId && x.Id != id).ToListAsync(ct)) m.IsDefault = false;

        Apply(a, dto);
        a.IsDefault = dto.IsDefault || a.IsDefault;
        await _db.SaveChangesAsync(ct);
        return Ok(ToDto(a));
    }

    [HttpPut("{id}/default")]
    public async Task<IActionResult> SetDefault(string id, CancellationToken ct)
    {
        var mine = await _db.Set<Address>().Where(a => a.UserId == UserId).ToListAsync(ct);
        if (!mine.Any(a => a.Id == id)) return NotFound(new { message = "العنوان غير موجود." });
        foreach (var m in mine) m.IsDefault = m.Id == id;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken ct)
    {
        var a = await _db.Set<Address>().FirstOrDefaultAsync(x => x.Id == id && x.UserId == UserId, ct);
        if (a == null) return NotFound(new { message = "العنوان غير موجود." });
        try
        {
            _db.Set<Address>().Remove(a);
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "لا يمكن حذف عنوان مرتبط بطلبات سابقة." });
        }
        return NoContent();
    }

    private static string? Validate(UpsertAddressDto d)
    {
        if (string.IsNullOrWhiteSpace(d.City) || d.City.Length > 50) return "المدينة مطلوبة.";
        if (string.IsNullOrWhiteSpace(d.District) || d.District.Length > 100) return "الحي مطلوب.";
        if (string.IsNullOrWhiteSpace(d.StreetAddress)) return "الشارع / وصف العنوان مطلوب.";
        if (!string.IsNullOrWhiteSpace(d.ShortAddress) && !ShortCode.IsMatch(d.ShortAddress.Trim()))
            return "العنوان المختصر يجب أن يكون 4 أحرف إنجليزية و4 أرقام، مثل RRRD2929.";
        return null;
    }

    private static void Apply(Address a, UpsertAddressDto d)
    {
        a.City = d.City.Trim();
        a.District = d.District.Trim();
        a.StreetAddress = d.StreetAddress.Trim();
        a.ShortAddress = string.IsNullOrWhiteSpace(d.ShortAddress) ? null : d.ShortAddress.Trim().ToUpperInvariant();
    }
}
