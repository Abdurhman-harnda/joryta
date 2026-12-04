namespace Joryta.Application.Dtos;

public record ProductOptionDto(
    int Id, string GroupKey, string GroupLabelAr, string SelectionType, bool IsRequired, string LabelAr,
    decimal PriceModifier, string? ImageUrl, bool IsDefault, int DisplayOrder, bool IsActive);

public record ProductOptionInputDto(
    string GroupKey, string GroupLabelAr, string SelectionType, bool IsRequired, string LabelAr,
    decimal PriceModifier, string? ImageUrl, bool IsDefault, int DisplayOrder, bool IsActive);

public record SetOptionImageDto(string? ImageUrl);
public record ServiceOptionImageDto(int OptionId, string ImageUrl);

public record ShareLinkDto(string Token);
public record PublicInvoiceDto(OrderDto Order, string? CustomerName);
