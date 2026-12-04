using System.Security.Claims;
using Joryta.Api.Helpers;
using Joryta.Application.Dtos;
using Joryta.Domain.Entities;
using Joryta.Domain.Enums;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

// Staff (Admin + PrintOperator) can manage orders. Catalog management is Admin only.
[Authorize(Policy = "RequirePrintOperator")]
[ApiController]
[Route("api/v1/admin")]
public class AdminController : ControllerBase
{
    private readonly JorytaDbContext _db;
    private readonly TelegramNotifier _tg;
    private readonly OrderMailer _mail;
    private readonly InvoiceLinks _links;
    public AdminController(JorytaDbContext db, TelegramNotifier tg, OrderMailer mail, InvoiceLinks links) { _db = db; _tg = tg; _mail = mail; _links = links; }

    private static readonly Dictionary<OrderStatus, string> StatusText = new()
    {
        [OrderStatus.InProduction] = "طلبك دخل مرحلة التنفيذ ✅",
        [OrderStatus.ReadyForShipping] = "طلبك جاهز 🎉 وبنوصله لك قريب",
        [OrderStatus.Shipped] = "طلبك في الطريق إليك 🚚",
        [OrderStatus.Completed] = "تم تسليم طلبك، شكراً لك 🌷",
    };

    // Sends a real test message so you can see Telegram's actual answer when alerts stop working
    [Authorize(Policy = "RequireAdmin")]
    [HttpPost("telegram-test")]
    public async Task<IActionResult> TelegramTest(CancellationToken ct)
    {
        var (ok, detail) = await _tg.SendAsync("✅ اختبار تنبيهات جوريتا — إذا وصلتك هذي الرسالة فالتنبيهات شغّالة.");
        return Ok(new { ok, detail, email = _mail.Enabled });
    }

    // ───────── Dashboard ─────────
    [HttpGet("stats")]
    public async Task<ActionResult<AdminStatsDto>> GetStats(CancellationToken ct)
    {
        var orders = _db.Orders.AsNoTracking();
        var byStatus = await orders.GroupBy(o => o.Status)
            .Select(g => new { g.Key, Count = g.Count() }).ToListAsync(ct);
        var revenue = await orders.Where(o => o.Status != OrderStatus.Cancelled)
            .SumAsync(o => (decimal?)o.TotalAmount, ct) ?? 0m;

        return Ok(new AdminStatsDto(
            byStatus.Sum(x => x.Count),
            revenue,
            byStatus.ToDictionary(x => x.Key.ToString(), x => x.Count),
            await _db.Products.CountAsync(p => p.IsActive, ct),
            await _db.CustomServices.CountAsync(s => s.IsActive, ct),
            await _db.Set<ProjectRequest>().CountAsync(r => r.Status == "pending", ct),
            await _db.Products.CountAsync(p => p.IsActive && p.StockQuantity <= 5, ct)));
    }

    // ───────── Orders ─────────
    [HttpGet("orders")]
    public async Task<ActionResult<List<AdminOrderDto>>> GetOrders([FromQuery] OrderStatus? status, CancellationToken ct)
    {
        var q = _db.Orders.AsNoTracking().Include(o => o.StandardItems).Include(o => o.CustomItems).AsQueryable();
        if (status.HasValue) q = q.Where(o => o.Status == status.Value);
        var orders = await q.OrderByDescending(o => o.CreatedAt).Take(200).ToListAsync(ct);

        var productIds = orders.SelectMany(o => o.StandardItems).Select(i => i.ProductId).Where(x => x != null).Distinct().ToList();
        var productNames = await _db.Products.AsNoTracking().Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.TitleAr, ct);
        var serviceIds = orders.SelectMany(o => o.CustomItems).Select(c => (int?)c.ServiceId).Where(x => x != null).Distinct().ToList();
        var serviceNames = await _db.CustomServices.AsNoTracking().Where(s => serviceIds.Contains(s.Id))
            .ToDictionaryAsync(s => s.Id, s => s.ServiceNameAr, ct);

        var userIds = orders.Select(o => o.UserId).Distinct().ToList();
        var customers = await _db.Set<User>().AsNoTracking().Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => new { u.FullName, u.PhoneNumber }, ct);

        var addrIds = orders.Select(o => o.AddressId).Where(x => !string.IsNullOrEmpty(x)).Distinct().ToList();
        var addresses = await _db.Set<Address>().AsNoTracking().Where(a => addrIds.Contains(a.Id))
            .ToDictionaryAsync(a => a.Id, a => $"{a.City} - {a.District} - {a.StreetAddress}" + (a.ShortAddress != null ? $" ({a.ShortAddress})" : ""), ct);

        var result = orders.Select(o => new AdminOrderDto(
            o.Id, o.OrderNumber, o.UserId,
            customers.TryGetValue(o.UserId, out var cu) ? cu.FullName : null,
            customers.TryGetValue(o.UserId, out var cu2) ? cu2.PhoneNumber : null,
            o.Status.ToString(), o.Subtotal, o.ShippingFee, o.TotalAmount,
            o.PaymentMethod, o.CreatedAt,
            o.AddressId != null && addresses.TryGetValue(o.AddressId, out var addr) ? addr : null,
            o.StandardItems.Select(i => new AdminStandardItemDto(
                i.Id, i.ProductId, i.ProductId != null && productNames.TryGetValue(i.ProductId, out var pn) ? pn : null,
                i.Quantity, i.UnitPrice, i.CustomNotes)).ToList(),
            o.CustomItems.Select(c =>
            {
                int? sid = c.ServiceId;
                return new AdminCustomItemDto(
                    c.Id, sid, sid.HasValue && serviceNames.TryGetValue(sid.Value, out var sn) ? sn : null,
                    c.UploadedFileUrl, c.DigitalProofUrl, c.ProofApproved, c.ProofApprovedAt,
                    c.SpecificationsJson, c.UnitPrice, c.Quantity);
            }).ToList())).ToList();

        return Ok(result);
    }

    [HttpPut("orders/{id}/status")]
    public async Task<IActionResult> SetOrderStatus(string id, [FromBody] UpdateOrderStatusDto dto, CancellationToken ct)
    {
        var order = await _db.Orders.Include(o => o.StandardItems).FirstOrDefaultAsync(o => o.Id == id, ct);
        if (order == null) return NotFound(new { message = "الطلب غير موجود." });
        if (order.Status == OrderStatus.Cancelled && dto.Status != OrderStatus.Cancelled)
            return BadRequest(new { message = "لا يمكن إعادة تفعيل طلب ملغي. أنشئ طلباً جديداً." });
        if (order.Status != dto.Status)
        {
            if (dto.Status == OrderStatus.Cancelled) { await OrderStock.RestockAsync(_db, order, ct); await CouponRules.ReleaseAsync(_db, order.Id, ct); }
            _db.Set<OrderLog>().Add(new OrderLog
            {
                OrderId = order.Id,
                PreviousStatus = order.Status.ToString(),
                NewStatus = dto.Status.ToString(),
                ChangedByUserId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            });
            order.Status = dto.Status;
            order.UpdatedAt = DateTime.UtcNow;
        }
        await _db.SaveChangesAsync(ct);
        if (StatusText.TryGetValue(dto.Status, out var msg) && _mail.Enabled)
        {
            var u = await _db.Set<User>().AsNoTracking().Where(x => x.Id == order.UserId).Select(x => new { x.FullName, x.Email }).FirstOrDefaultAsync(ct);
            _mail.SendOrder(u?.Email, u?.FullName ?? "", order.OrderNumber, new[] { msg }, order.TotalAmount, _links.Url(order.Id), "تحديث على طلبك:");
        }
        return Ok(new { status = order.Status.ToString() });
    }

    // ───────── Products (Admin) ─────────
    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("products")]
    public async Task<ActionResult<List<AdminProductDto>>> GetProducts(CancellationToken ct)
    {
        var list = await _db.Products.AsNoTracking().Include(p => p.Category).Include(p => p.Images)
            .OrderByDescending(p => p.CreatedAt).ToListAsync(ct);
        return Ok(list.Select(ToDto).ToList());
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPost("products")]
    public async Task<ActionResult> CreateProduct([FromBody] UpsertProductDto dto, CancellationToken ct)
    {
        var p = new Product { Id = Guid.NewGuid().ToString() };
        Apply(p, dto);
        _db.Products.Add(p);
        await _db.SaveChangesAsync(ct);

        // Columns mapped with HasDefaultValue(...) ignore CLR-default values on INSERT (false / 0),
        // so re-apply them with an UPDATE when they differ from what the database filled in.
        p.IsActive = dto.IsActive;
        p.StockQuantity = Math.Max(0, dto.StockQuantity);
        await _db.SaveChangesAsync(ct);
        return Ok(new { id = p.Id });
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPut("products/{id}")]
    public async Task<ActionResult> UpdateProduct(string id, [FromBody] UpsertProductDto dto, CancellationToken ct)
    {
        var p = await _db.Products.Include(x => x.Images).FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p == null) return NotFound(new { message = "المنتج غير موجود." });
        Apply(p, dto);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private void Apply(Product p, UpsertProductDto dto)
    {
        p.CategoryId = dto.CategoryId;
        p.TitleAr = dto.TitleAr;
        p.TitleEn = dto.TitleEn;
        p.DescriptionAr = dto.DescriptionAr;
        p.BasePrice = dto.BasePrice;
        p.MinOrderQuantity = Math.Max(1, dto.MinOrderQuantity);
        p.StockQuantity = Math.Max(0, dto.StockQuantity);
        p.IsFeatured = dto.IsFeatured;
        p.IsActive = dto.IsActive;

        if (dto.ImageUrls != null)
        {
            _db.RemoveRange(p.Images.ToList());
            p.Images.Clear();
            for (var i = 0; i < dto.ImageUrls.Count; i++)
                p.Images.Add(new ProductImage { ImageUrl = dto.ImageUrls[i], DisplayOrder = i + 1 });
        }
    }

    private static AdminProductDto ToDto(Product p) => new(
        p.Id, p.CategoryId, p.Category?.NameAr, p.TitleAr, p.TitleEn, p.DescriptionAr, p.BasePrice,
        p.MinOrderQuantity, p.StockQuantity, p.IsFeatured, p.IsActive,
        p.Images.OrderBy(i => i.DisplayOrder).Select(i => i.ImageUrl).ToList());

    // ───────── Services & options (Admin) ─────────
    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("services")]
    public async Task<ActionResult<List<AdminServiceDto>>> GetServices(CancellationToken ct)
    {
        var list = await _db.CustomServices.AsNoTracking().Include(s => s.Options).ToListAsync(ct);
        return Ok(list.Select(s => new AdminServiceDto(
            s.Id, s.ServiceNameAr, s.ServiceSlug, s.DescriptionAr, s.BasePrice, s.RequiresFileUpload,
            s.MaxFileSizeMb, s.IsActive,
            s.Options.Select(o => new ServiceOptionDto(o.Id, o.OptionGroup, o.OptionLabelAr, o.PriceModifier, o.IsDefault)).ToList()
        )).ToList());
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPost("services")]
    public async Task<ActionResult> CreateService([FromBody] UpsertServiceDto dto, CancellationToken ct)
    {
        if (await _db.CustomServices.AnyAsync(s => s.ServiceSlug == dto.ServiceSlug, ct))
            return Conflict(new { message = "الرابط المختصر (slug) مستخدم من قبل." });
        var s = new CustomService();
        Apply(s, dto);
        _db.CustomServices.Add(s);
        await _db.SaveChangesAsync(ct);

        // Same HasDefaultValue quirk as products (see CreateProduct)
        s.IsActive = dto.IsActive;
        s.RequiresFileUpload = dto.RequiresFileUpload;
        await _db.SaveChangesAsync(ct);
        return Ok(new { id = s.Id });
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPut("services/{id:int}")]
    public async Task<ActionResult> UpdateService(int id, [FromBody] UpsertServiceDto dto, CancellationToken ct)
    {
        var s = await _db.CustomServices.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (s == null) return NotFound(new { message = "الخدمة غير موجودة." });
        if (await _db.CustomServices.AnyAsync(x => x.ServiceSlug == dto.ServiceSlug && x.Id != id, ct))
            return Conflict(new { message = "الرابط المختصر (slug) مستخدم من قبل." });
        Apply(s, dto);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static void Apply(CustomService s, UpsertServiceDto dto)
    {
        s.ServiceNameAr = dto.ServiceNameAr;
        s.ServiceSlug = dto.ServiceSlug;
        s.DescriptionAr = dto.DescriptionAr;
        s.BasePrice = dto.BasePrice;
        s.RequiresFileUpload = dto.RequiresFileUpload;
        s.MaxFileSizeMb = Math.Max(1, dto.MaxFileSizeMb);
        s.IsActive = dto.IsActive;
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPost("services/{id:int}/options")]
    public async Task<ActionResult> AddOption(int id, [FromBody] CreateServiceOptionDto dto, CancellationToken ct)
    {
        if (!await _db.CustomServices.AnyAsync(s => s.Id == id, ct))
            return NotFound(new { message = "الخدمة غير موجودة." });
        var o = new ServiceOption
        {
            ServiceId = id, OptionGroup = dto.OptionGroup, OptionLabelAr = dto.OptionLabelAr,
            PriceModifier = dto.PriceModifier, IsDefault = dto.IsDefault
        };
        _db.ServiceOptions.Add(o);
        await _db.SaveChangesAsync(ct);
        return Ok(new { id = o.Id });
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPut("options/{optionId:int}")]
    public async Task<ActionResult> UpdateOption(int optionId, [FromBody] CreateServiceOptionDto dto, CancellationToken ct)
    {
        var o = await _db.ServiceOptions.FirstOrDefaultAsync(x => x.Id == optionId, ct);
        if (o == null) return NotFound(new { message = "الخيار غير موجود." });
        o.OptionGroup = dto.OptionGroup; o.OptionLabelAr = dto.OptionLabelAr;
        o.PriceModifier = dto.PriceModifier; o.IsDefault = dto.IsDefault;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpDelete("options/{optionId:int}")]
    public async Task<ActionResult> DeleteOption(int optionId, CancellationToken ct)
    {
        var o = await _db.ServiceOptions.FirstOrDefaultAsync(x => x.Id == optionId, ct);
        if (o == null) return NotFound(new { message = "الخيار غير موجود." });
        _db.ServiceOptions.Remove(o);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    // ───────── Categories (Admin) ─────────
    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("categories")]
    public async Task<ActionResult<List<AdminCategoryDto>>> GetCategories(CancellationToken ct)
    {
        var list = await _db.Set<Category>().AsNoTracking().OrderBy(c => c.DisplayOrder).ToListAsync(ct);
        var counts = await _db.Products.AsNoTracking().Where(p => p.CategoryId != null)
            .GroupBy(p => p.CategoryId!.Value).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        return Ok(list.Select(c => new AdminCategoryDto(c.Id, c.NameAr, c.NameEn, c.Slug, c.DisplayOrder, c.IsActive,
            counts.TryGetValue(c.Id, out var n) ? n : 0)).ToList());
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPost("categories")]
    public async Task<ActionResult> CreateCategory([FromBody] UpsertCategoryDto dto, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(dto.NameAr) || string.IsNullOrWhiteSpace(dto.Slug))
            return BadRequest(new { message = "الاسم والرابط المختصر مطلوبان." });
        if (await _db.Set<Category>().AnyAsync(c => c.Slug == dto.Slug, ct))
            return Conflict(new { message = "الرابط المختصر (slug) مستخدم من قبل." });
        var c = new Category { NameAr = dto.NameAr.Trim(), NameEn = (dto.NameEn ?? dto.NameAr).Trim(), Slug = dto.Slug.Trim(), DisplayOrder = dto.DisplayOrder };
        _db.Add(c);
        await _db.SaveChangesAsync(ct);
        c.IsActive = dto.IsActive;   // HasDefaultValue quirk
        await _db.SaveChangesAsync(ct);
        return Ok(new { id = c.Id });
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPut("categories/{id:int}")]
    public async Task<ActionResult> UpdateCategory(int id, [FromBody] UpsertCategoryDto dto, CancellationToken ct)
    {
        var c = await _db.Set<Category>().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c == null) return NotFound(new { message = "التصنيف غير موجود." });
        if (await _db.Set<Category>().AnyAsync(x => x.Slug == dto.Slug && x.Id != id, ct))
            return Conflict(new { message = "الرابط المختصر (slug) مستخدم من قبل." });
        c.NameAr = dto.NameAr.Trim(); c.NameEn = (dto.NameEn ?? dto.NameAr).Trim(); c.Slug = dto.Slug.Trim();
        c.DisplayOrder = dto.DisplayOrder; c.IsActive = dto.IsActive;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    // ───────── Alerts (polled by the admin bell) ─────────
    [HttpGet("alerts")]
    public async Task<ActionResult<AdminAlertsDto>> Alerts(CancellationToken ct)
    {
        var pending = await _db.Orders.CountAsync(o => o.Status == OrderStatus.PendingPayment || o.Status == OrderStatus.PendingProofApproval, ct);
        var latest = await _db.Orders.AsNoTracking().OrderByDescending(o => o.OrderNumber)
            .Select(o => new { o.OrderNumber, o.CreatedAt }).FirstOrDefaultAsync(ct);
        var reqs = await _db.Set<ProjectRequest>().CountAsync(r => r.Status == "pending", ct);
        return Ok(new AdminAlertsDto(pending, latest?.OrderNumber ?? 0, latest?.CreatedAt, reqs));
    }

    // ───────── Sales report (last N days, Riyadh time) ─────────
    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("reports")]
    public async Task<ActionResult<AdminReportDto>> Reports([FromQuery] int days = 14, CancellationToken ct = default)
    {
        days = Math.Clamp(days, 1, 90);
        var offset = TimeSpan.FromHours(3);
        var today = (DateTime.UtcNow + offset).Date;
        var from = today.AddDays(-(days - 1));
        var sinceUtc = from - offset;

        var orders = await _db.Orders.AsNoTracking().Include(o => o.StandardItems).Include(o => o.CustomItems)
            .Where(o => o.CreatedAt >= sinceUtc && o.Status != OrderStatus.Cancelled).ToListAsync(ct);

        var perDay = orders.GroupBy(o => (o.CreatedAt + offset).Date).ToDictionary(g => g.Key, g => (g.Count(), g.Sum(x => x.TotalAmount)));
        var list = Enumerable.Range(0, days).Select(i => from.AddDays(i))
            .Select(d => new DayStatDto(d.ToString("yyyy-MM-dd"), perDay.TryGetValue(d, out var v) ? v.Item1 : 0, perDay.TryGetValue(d, out var v2) ? v2.Item2 : 0m)).ToList();

        var pIds = orders.SelectMany(o => o.StandardItems).Select(i => i.ProductId).Where(x => x != null).Distinct().ToList();
        var pNames = await _db.Products.AsNoTracking().Where(p => pIds.Contains(p.Id)).ToDictionaryAsync(p => p.Id, p => p.TitleAr, ct);
        var sIds = orders.SelectMany(o => o.CustomItems).Select(c => c.ServiceId).Distinct().ToList();
        var sNames = await _db.CustomServices.AsNoTracking().Where(s => sIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id, s => s.ServiceNameAr, ct);

        var top = orders.SelectMany(o => o.StandardItems)
            .Select(i => (Name: i.ProductId != null && pNames.TryGetValue(i.ProductId, out var n) ? n : "منتج", i.Quantity, Rev: i.UnitPrice * i.Quantity))
            .Concat(orders.SelectMany(o => o.CustomItems)
                .Select(c => (Name: sNames.TryGetValue(c.ServiceId, out var n) ? n : "طباعة", c.Quantity, Rev: c.UnitPrice * c.Quantity)))
            .GroupBy(x => x.Name)
            .Select(g => new TopItemDto(g.Key, g.Sum(x => x.Quantity), g.Sum(x => x.Rev)))
            .OrderByDescending(x => x.Revenue).Take(6).ToList();

        var revenue = orders.Sum(o => o.TotalAmount);
        return Ok(new AdminReportDto(list, top, orders.Count, revenue, orders.Count > 0 ? Math.Round(revenue / orders.Count, 2) : 0m));
    }

    // ───────── Customers & behaviour (admin only) ─────────
    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("customers")]
    public async Task<ActionResult<List<AdminCustomerDto>>> Customers(CancellationToken ct)
    {
        var users = await _db.Set<User>().AsNoTracking().OrderByDescending(u => u.CreatedAt).Take(1000).ToListAsync(ct);
        var stats = await _db.Orders.AsNoTracking().GroupBy(o => o.UserId).Select(g => new
        {
            UserId = g.Key,
            Count = g.Count(x => x.Status != OrderStatus.Cancelled),
            Cancelled = g.Count(x => x.Status == OrderStatus.Cancelled),
            Spent = g.Where(x => x.Status != OrderStatus.Cancelled).Sum(x => (decimal?)x.TotalAmount) ?? 0m,
            Last = g.Max(x => (DateTime?)x.CreatedAt)
        }).ToDictionaryAsync(x => x.UserId, ct);
        var reqs = await _db.Set<ProjectRequest>().AsNoTracking().GroupBy(r => r.UserId)
            .Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);

        return Ok(users.Select(u => BuildCustomer(u, stats.TryGetValue(u.Id, out var s) ? (s.Count, s.Cancelled, s.Spent, s.Last) : (0, 0, 0m, null),
            reqs.TryGetValue(u.Id, out var n) ? n : 0)).ToList());
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("customers/{id}")]
    public async Task<ActionResult<AdminCustomerDetailDto>> CustomerDetail(string id, CancellationToken ct)
    {
        var u = await _db.Set<User>().AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (u == null) return NotFound(new { message = "العميل غير موجود." });
        var orders = await _db.Orders.AsNoTracking().Where(o => o.UserId == id).OrderByDescending(o => o.CreatedAt).Take(100).ToListAsync(ct);
        var reqs = await _db.Set<ProjectRequest>().AsNoTracking().Where(r => r.UserId == id).OrderByDescending(r => r.CreatedAt).Take(50).ToListAsync(ct);
        var coupons = await _db.Set<Coupon>().AsNoTracking().Where(c => c.UserId == id).OrderByDescending(c => c.CreatedAt).Take(50).ToListAsync(ct);

        var active = orders.Where(o => o.Status != OrderStatus.Cancelled).ToList();
        var cust = BuildCustomer(u, (active.Count, orders.Count - active.Count, active.Sum(o => o.TotalAmount),
            orders.Count > 0 ? orders.Max(o => o.CreatedAt) : (DateTime?)null), reqs.Count);
        return Ok(new AdminCustomerDetailDto(cust,
            orders.Select(o => new AdminCustomerOrderDto(o.Id, o.OrderNumber, o.Status.ToString(), o.TotalAmount, o.PaymentMethod, o.CreatedAt)).ToList(),
            reqs.Select(r => new ProjectRequestDto(r.Id, r.RequestType, r.Title, r.Details, r.Deadline, r.FileUrl, r.Status, r.QuotedPrice, r.AdminNote, r.CreatedAt, r.UpdatedAt)).ToList(),
            coupons.Select(c => CouponsController.ToDto(c, u.FullName, u.PhoneNumber)).ToList()));
    }

    private static AdminCustomerDto BuildCustomer(User u, (int Count, int Cancelled, decimal Spent, DateTime? Last) s, int requests) => new(
        u.Id, u.FullName, u.PhoneNumber, u.Email, u.Role, u.IsActive, u.CreatedAt,
        s.Count, s.Cancelled, s.Spent, s.Count > 0 ? Math.Round(s.Spent / s.Count, 2) : 0m, s.Last, requests);
}
