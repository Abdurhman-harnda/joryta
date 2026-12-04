using Joryta.Domain.Entities;

namespace Joryta.Api.Helpers;

public static class ProductOptionRules
{
    /// Validates the customer's picks against a product's active options.
    /// Required groups fall back to their default so a quick "add to cart" still works.
    public static (List<ProductOption> Selected, string Summary, string? Error) Resolve(
        IReadOnlyCollection<ProductOption> productOptions, IEnumerable<int>? requested)
    {
        var ids = (requested ?? Enumerable.Empty<int>()).Distinct().ToList();
        var chosen = new List<ProductOption>();
        foreach (var id in ids)
        {
            var o = productOptions.FirstOrDefault(x => x.Id == id);
            if (o == null) return (chosen, "", "خيارات المنتج المحددة غير صالحة.");
            chosen.Add(o);
        }
        foreach (var g in productOptions.GroupBy(o => o.GroupKey))
        {
            var first = g.First();
            var picked = chosen.Where(c => c.GroupKey == g.Key).ToList();
            if (first.SelectionType == "single" && picked.Count > 1)
                return (chosen, "", $"اختر خياراً واحداً فقط في «{first.GroupLabelAr}».");
            if (picked.Count == 0 && first.IsRequired)
            {
                var def = g.Where(x => x.IsDefault).OrderBy(x => x.DisplayOrder).FirstOrDefault();
                if (def == null) return (chosen, "", $"اختر «{first.GroupLabelAr}» أولاً.");
                chosen.Add(def);
            }
        }
        var ordered = chosen.OrderBy(c => c.DisplayOrder).ThenBy(c => c.Id).ToList();
        var summary = string.Join(" • ", ordered.GroupBy(c => c.GroupKey)
            .Select(g => $"{g.First().GroupLabelAr}: {string.Join(" + ", g.Select(x => x.LabelAr))}"));
        return (ordered, summary, null);
    }
}
