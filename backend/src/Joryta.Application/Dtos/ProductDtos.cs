namespace Joryta.Application.Dtos;



public record ProductImageDto(
    int Id,
    string ImageUrl,
    int DisplayOrder
);

public record ProductListDto(
    string Id,
    int? CategoryId,
    string? CategoryNameAr,
    string TitleAr,
    string? TitleEn,
    decimal BasePrice,
    int MinOrderQuantity,
    bool IsFeatured,
    string? MainImageUrl
);

public record ProductDetailDto(
    string Id,
    int? CategoryId,
    string? CategoryNameAr,
    string TitleAr,
    string? TitleEn,
    string? DescriptionAr,
    decimal BasePrice,
    int MinOrderQuantity,
    int StockQuantity,
    bool IsFeatured,
    List<ProductImageDto> Images
);

public record CreateProductDto(
    int? CategoryId,
    string TitleAr,
    string? TitleEn,
    string? DescriptionAr,
    decimal BasePrice,
    int MinOrderQuantity = 1,
    int StockQuantity = 100,
    bool IsFeatured = false,
    List<string>? ImageUrls = null
);