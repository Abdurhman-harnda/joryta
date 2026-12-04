using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[ApiController]
[Route("api/v1/products")]
public class ProductsController : ControllerBase
{
    private readonly JorytaDbContext _db;

    public ProductsController(JorytaDbContext db)
    {
        _db = db;
    }

    // GET: api/v1/products?categoryId=1&featuredOnly=true
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProductListDto>>> GetProducts(
        [FromQuery] int? categoryId, 
        [FromQuery] bool? featuredOnly)
    {
        var query = _db.Set<Product>()
            .AsNoTracking()
            .Where(p => p.IsActive);

        if (categoryId.HasValue)
            query = query.Where(p => p.CategoryId == categoryId.Value);

        if (featuredOnly.HasValue && featuredOnly.Value)
            query = query.Where(p => p.IsFeatured);

        var products = await query
            .Select(p => new ProductListDto(
                p.Id,
                p.CategoryId,
                p.Category != null ? p.Category.NameAr : null,
                p.TitleAr,
                p.TitleEn,
                p.BasePrice,
                p.MinOrderQuantity,
                p.IsFeatured,
                p.Images.OrderBy(i => i.DisplayOrder).Select(i => i.ImageUrl).FirstOrDefault()
            ))
            .ToListAsync();

        return Ok(products);
    }

    // GET: api/v1/products/categories
    [HttpGet("categories")]
    public async Task<ActionResult<IEnumerable<CategoryDto>>> GetCategories()
    {
        var categories = await _db.Set<Category>()
            .AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .Select(c => new CategoryDto(
                c.Id,
                c.NameAr,
                c.NameEn,
                c.Slug,
                c.DisplayOrder
            ))
            .ToListAsync();

        return Ok(categories);
    }

    // GET: api/v1/products/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<ProductDetailDto>> GetProductById(string id)
    {
        var product = await _db.Set<Product>()
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == id && p.IsActive);

        if (product == null)
            return NotFound(new { message = "المنتج غير موجود" });

        var dto = new ProductDetailDto(
            product.Id,
            product.CategoryId,
            product.Category?.NameAr,
            product.TitleAr,
            product.TitleEn,
            product.DescriptionAr,
            product.BasePrice,
            product.MinOrderQuantity,
            product.StockQuantity,
            product.IsFeatured,
            product.Images.OrderBy(i => i.DisplayOrder)
                          .Select(i => new ProductImageDto(i.Id, i.ImageUrl, i.DisplayOrder))
                          .ToList()
        );

        return Ok(dto);
    }

    // POST: api/v1/products (Admin)
    [Authorize(Policy = "RequireAdmin")]
    [HttpPost]
    public async Task<ActionResult> CreateProduct([FromBody] CreateProductDto dto)
    {
        var product = new Product
        {
            Id = Guid.NewGuid().ToString(),
            CategoryId = dto.CategoryId,
            TitleAr = dto.TitleAr,
            TitleEn = dto.TitleEn,
            DescriptionAr = dto.DescriptionAr,
            BasePrice = dto.BasePrice,
            MinOrderQuantity = dto.MinOrderQuantity,
            StockQuantity = dto.StockQuantity,
            IsFeatured = dto.IsFeatured
        };

        if (dto.ImageUrls != null)
        {
            for (int i = 0; i < dto.ImageUrls.Count; i++)
            {
                product.Images.Add(new ProductImage
                {
                    ImageUrl = dto.ImageUrls[i],
                    DisplayOrder = i + 1
                });
            }
        }

        _db.Set<Product>().Add(product);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetProductById), new { id = product.Id }, new { id = product.Id });
    }
}