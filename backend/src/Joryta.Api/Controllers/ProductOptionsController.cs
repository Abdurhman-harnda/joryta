using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[ApiController]
[Route("api/v1")]
public class ProductOptionsController : ControllerBase
{
    private const string UploadsPrefix = "/api/v1/uploads/files/";
    private readonly JorytaDbContext _db;
    public ProductOptionsController(JorytaDbContext db) => _db = db;

    private static ProductOptionDto ToDto(ProductOption o) => new(
        o.Id, o.GroupKey, o.GroupLabelAr, o.SelectionType, o.IsRequired, o.LabelAr, o.PriceModifier, o.ImageUrl, o.IsDefault, o.DisplayOrder, o.IsActive);

    [HttpGet("products/{id}/options")]
    public async Task<ActionResult<List<ProductOptionDto>>> ForProduct(string id, CancellationToken ct) =>
        Ok((await _db.Set<ProductOption>().AsNoTracking().Where(o => o.ProductId == id && o.IsActive)
            .OrderBy(o => o.DisplayOrder).ThenBy(o => o.Id).ToListAsync(ct)).Select(ToDto).ToList());

    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("admin/products/{id}/options")]
    public async Task<ActionResult<List<ProductOptionDto>>> ForProductAdmin(string id, CancellationToken ct) =>
        Ok((await _db.Set<ProductOption>().AsNoTracking().Where(o => o.ProductId == id)
            .OrderBy(o => o.DisplayOrder).ThenBy(o => o.Id).ToListAsync(ct)).Select(ToDto).ToList());

    // Replace-all: the editor sends the full list, the server stores exactly that.
    [Authorize(Policy = "RequireAdmin")]
    [HttpPut("admin/products/{id}/options")]
    public async Task<IActionResult> Replace(string id, [FromBody] List<ProductOptionInputDto> list, CancellationToken ct)
    {
        if (!await _db.Products.AnyAsync(p => p.Id == id, ct)) return NotFound(new { message = "المنتج غير موجود." });
        if (list.Count > 60) return BadRequest(new { message = "عدد الخيارات كبير جداً." });
        foreach (var o in list)
        {
            if (string.IsNullOrWhiteSpace(o.LabelAr) || string.IsNullOrWhiteSpace(o.GroupLabelAr) || string.IsNullOrWhiteSpace(o.GroupKey))
                return BadRequest(new { message = "اسم المجموعة واسم الخيار مطلوبان." });
            if (o.SelectionType is not ("single" or "multi")) return BadRequest(new { message = "نوع الاختيار غير صالح." });
            if (o.PriceModifier < -1000 || o.PriceModifier > 10000) return BadRequest(new { message = "سعر غير صالح." });
            if (!string.IsNullOrWhiteSpace(o.ImageUrl) && !o.ImageUrl.StartsWith(UploadsPrefix) && !o.ImageUrl.StartsWith("/images/"))
                return BadRequest(new { message = "رابط الصورة غير صالح." });
        }
        var old = await _db.Set<ProductOption>().Where(o => o.ProductId == id).ToListAsync(ct);
        _db.Set<ProductOption>().RemoveRange(old);
        var n = 0;
        foreach (var o in list)
            _db.Set<ProductOption>().Add(new ProductOption
            {
                ProductId = id, GroupKey = Slug(o.GroupKey), GroupLabelAr = o.GroupLabelAr.Trim(), SelectionType = o.SelectionType,
                IsRequired = o.IsRequired, LabelAr = o.LabelAr.Trim(), PriceModifier = o.PriceModifier,
                ImageUrl = string.IsNullOrWhiteSpace(o.ImageUrl) ? null : o.ImageUrl, IsDefault = o.IsDefault, DisplayOrder = n++, IsActive = o.IsActive
            });
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static string Slug(string s)
    {
        var t = new string(s.Trim().ToLowerInvariant().Select(c => char.IsLetterOrDigit(c) && c < 128 ? c : '_').ToArray()).Trim('_');
        return t.Length == 0 ? "grp" : t[..Math.Min(t.Length, 40)];
    }

    // ───── pictures for options of custom services (favor builder) ─────
    [HttpGet("services/option-images")]
    public async Task<ActionResult<List<ServiceOptionImageDto>>> OptionImages(CancellationToken ct) =>
        Ok(await _db.Set<ServiceOptionImage>().AsNoTracking().Select(x => new ServiceOptionImageDto(x.OptionId, x.ImageUrl)).ToListAsync(ct));

    [Authorize(Policy = "RequireAdmin")]
    [HttpPut("admin/options/{optionId:int}/image")]
    public async Task<IActionResult> SetOptionImage(int optionId, [FromBody] SetOptionImageDto dto, CancellationToken ct)
    {
        if (!await _db.ServiceOptions.AnyAsync(o => o.Id == optionId, ct)) return NotFound(new { message = "الخيار غير موجود." });
        var row = await _db.Set<ServiceOptionImage>().FirstOrDefaultAsync(x => x.OptionId == optionId, ct);
        if (string.IsNullOrWhiteSpace(dto.ImageUrl)) { if (row != null) _db.Remove(row); }
        else
        {
            if (!dto.ImageUrl.StartsWith(UploadsPrefix) && !dto.ImageUrl.StartsWith("/images/")) return BadRequest(new { message = "رابط الصورة غير صالح." });
            if (row == null) _db.Add(new ServiceOptionImage { OptionId = optionId, ImageUrl = dto.ImageUrl }); else row.ImageUrl = dto.ImageUrl;
        }
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
