using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[ApiController]
[Route("api/v1/services")]
public class ServicesController : ControllerBase
{
    private readonly JorytaDbContext _db;

    public ServicesController(JorytaDbContext db)
    {
        _db = db;
    }

    // GET: api/v1/services
    [HttpGet]
    public async Task<ActionResult<IEnumerable<CustomServiceDto>>> GetServices()
    {
        var services = await _db.Set<CustomService>()
            .AsNoTracking()
            .Where(s => s.IsActive)
            .Include(s => s.Options)
            .Select(s => new CustomServiceDto(
                s.Id,
                s.ServiceNameAr,
                s.ServiceSlug,
                s.DescriptionAr,
                s.BasePrice,
                s.RequiresFileUpload,
                s.MaxFileSizeMb,
                s.Options.Select(o => new ServiceOptionDto(
                    o.Id,
                    o.OptionGroup,
                    o.OptionLabelAr,
                    o.PriceModifier,
                    o.IsDefault
                )).ToList()
            ))
            .ToListAsync();

        return Ok(services);
    }

    // GET: api/v1/services/{slug}
    [HttpGet("{slug}")]
    public async Task<ActionResult<CustomServiceDto>> GetServiceBySlug(string slug)
    {
        var service = await _db.Set<CustomService>()
            .AsNoTracking()
            .Include(s => s.Options)
            .FirstOrDefaultAsync(s => s.ServiceSlug == slug && s.IsActive);

        if (service == null)
            return NotFound(new { message = "خدمة الطباعة المخصصة غير موجودة" });

        var dto = new CustomServiceDto(
            service.Id,
            service.ServiceNameAr,
            service.ServiceSlug,
            service.DescriptionAr,
            service.BasePrice,
            service.RequiresFileUpload,
            service.MaxFileSizeMb,
            service.Options.Select(o => new ServiceOptionDto(
                o.Id,
                o.OptionGroup,
                o.OptionLabelAr,
                o.PriceModifier,
                o.IsDefault
            )).ToList()
        );

        return Ok(dto);
    }

    // POST: api/v1/services (Admin)
    [Authorize(Policy = "RequireAdmin")]
    [HttpPost]
    public async Task<ActionResult> CreateCustomService([FromBody] CreateCustomServiceDto dto)
    {
        var service = new CustomService
        {
            ServiceNameAr = dto.ServiceNameAr,
            ServiceSlug = dto.ServiceSlug,
            DescriptionAr = dto.DescriptionAr,
            BasePrice = dto.BasePrice,
            RequiresFileUpload = dto.RequiresFileUpload,
            MaxFileSizeMb = dto.MaxFileSizeMb
        };

        foreach (var opt in dto.Options)
        {
            service.Options.Add(new ServiceOption
            {
                OptionGroup = opt.OptionGroup,
                OptionLabelAr = opt.OptionLabelAr,
                PriceModifier = opt.PriceModifier,
                IsDefault = opt.IsDefault
            });
        }

        _db.Set<CustomService>().Add(service);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetServiceBySlug), new { slug = service.ServiceSlug }, new { id = service.Id });
    }
}