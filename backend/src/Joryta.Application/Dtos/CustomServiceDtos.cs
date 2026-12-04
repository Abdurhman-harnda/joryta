namespace Joryta.Application.Dtos;


public record CreateCustomServiceDto(
    string ServiceNameAr,
    string ServiceSlug,
    string? DescriptionAr,
    decimal BasePrice,
    bool RequiresFileUpload,
    int MaxFileSizeMb,
    List<CreateServiceOptionDto> Options
);

public record CreateServiceOptionDto(
    string OptionGroup,
    string OptionLabelAr,
    decimal PriceModifier,
    bool IsDefault
);