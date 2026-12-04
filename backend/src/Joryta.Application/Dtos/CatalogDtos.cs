namespace Joryta.Application.Dtos;

// Category & Product DTOs
public record CategoryDto(
    int Id,
    string NameAr,
    string NameEn,
    string Slug,
    int DisplayOrder
);

public record ProductDto(
    string Id,
    int? CategoryId,
    string TitleAr,
    string? TitleEn,
    string? DescriptionAr,
    decimal BasePrice,
    int MinOrderQuantity,
    int StockQuantity,
    bool IsFeatured
);

// Custom Print Service DTOs
public record ServiceOptionDto(
    int Id,
    string OptionGroup,
    string OptionLabelAr,
    decimal PriceModifier,
    bool IsDefault
);

public record CustomServiceDto(
    int Id,
    string ServiceNameAr,
    string ServiceSlug,
    string? DescriptionAr,
    decimal BasePrice,
    bool RequiresFileUpload,
    int MaxFileSizeMb,
    List<ServiceOptionDto> Options
);

// Price Calculation DTOs
public record CalculateCustomPriceRequestDto(
    int ServiceId,
    List<int> SelectedOptionIds,
    int Quantity
);

public record CustomPriceCalculationResultDto(
    int ServiceId,
    int Quantity,
    decimal BaseUnitPrice,
    decimal OptionsModifierTotal,
    decimal FinalUnitPrice,
    decimal TotalAmount,
    string Currency = "SAR"
);