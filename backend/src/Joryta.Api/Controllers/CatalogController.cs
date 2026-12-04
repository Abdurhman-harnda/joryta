using Joryta.Application.Dtos;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

// Browsing endpoints live in ProductsController (/products, /products/categories)
// and ServicesController (/services). This controller only keeps the price calculator.
[ApiController]
[Route("api/v1/catalog")]
public class CatalogController : ControllerBase
{
    private readonly JorytaDbContext _db;

    public CatalogController(JorytaDbContext db) => _db = db;

    [HttpPost("calculate-custom-price")]
    public async Task<ActionResult<CustomPriceCalculationResultDto>> CalculateCustomPrice(
        [FromBody] CalculateCustomPriceRequestDto request, CancellationToken ct)
    {
        var service = await _db.CustomServices
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == request.ServiceId && s.IsActive, ct);

        if (service == null)
            return NotFound(new { message = "خدمة الطباعة المحددة غير موجودة أو غير متاحة." });

        if (request.Quantity <= 0)
            return BadRequest(new { message = "الكمية يجب أن تكون أكبر من صفر." });

        var ids = request.SelectedOptionIds.Distinct().ToList();
        var selected = await _db.ServiceOptions
            .AsNoTracking()
            .Where(o => ids.Contains(o.Id) && o.ServiceId == service.Id)
            .ToListAsync(ct);

        if (selected.Count != ids.Count)
            return BadRequest(new { message = "خيارات الطباعة المحددة غير صالحة لهذه الخدمة." });

        var modifiers = selected.Sum(o => o.PriceModifier);
        var unit = service.BasePrice + modifiers;

        return Ok(new CustomPriceCalculationResultDto(
            service.Id, request.Quantity, service.BasePrice, modifiers, unit, unit * request.Quantity));
    }
}
