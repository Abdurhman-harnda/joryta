using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Helpers;

public static class OrderStock
{
    // Puts the quantities of a cancelled order back into stock (call before SaveChanges).
    public static async Task RestockAsync(JorytaDbContext db, Order order, CancellationToken ct)
    {
        var items = order.StandardItems.Where(i => i.ProductId != null).ToList();
        if (items.Count == 0) return;
        var ids = items.Select(i => i.ProductId!).Distinct().ToList();
        var products = await db.Products.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id, ct);
        foreach (var i in items)
            if (products.TryGetValue(i.ProductId!, out var p)) p.StockQuantity += i.Quantity;
    }
}
