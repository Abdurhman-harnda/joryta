using Joryta.Domain.Enums;

namespace Joryta.Application.Dtos;

public record AdminStatsDto(
    int TotalOrders,
    decimal Revenue,
    Dictionary<string, int> ByStatus,
    int ActiveProducts,
    int ActiveServices,
    int PendingRequests,
    int LowStockProducts
);

public record UpdateOrderStatusDto(OrderStatus Status);

public record AdminStandardItemDto(string Id, string? ProductId, string? ProductTitle, int Quantity, decimal UnitPrice, string? CustomNotes);

public record AdminCustomItemDto(
    string Id, int? ServiceId, string? ServiceName, string UploadedFileUrl, string? DigitalProofUrl,
    bool ProofApproved, DateTime? ProofApprovedAt, string SpecificationsJson, decimal UnitPrice, int Quantity
);

public record AdminOrderDto(
    string Id, int OrderNumber, string UserId, string? CustomerName, string? CustomerPhone, string Status, decimal Subtotal, decimal ShippingFee,
    decimal TotalAmount, string? PaymentMethod, DateTime CreatedAt, string? DeliveryAddress,
    List<AdminStandardItemDto> StandardItems, List<AdminCustomItemDto> CustomItems
);

public record AdminProductDto(
    string Id, int? CategoryId, string? CategoryNameAr, string TitleAr, string? TitleEn, string? DescriptionAr,
    decimal BasePrice, int MinOrderQuantity, int StockQuantity, bool IsFeatured, bool IsActive, List<string> ImageUrls
);

public record UpsertProductDto(
    int? CategoryId, string TitleAr, string? TitleEn, string? DescriptionAr, decimal BasePrice,
    int MinOrderQuantity, int StockQuantity, bool IsFeatured, bool IsActive, List<string>? ImageUrls
);

public record AdminServiceDto(
    int Id, string ServiceNameAr, string ServiceSlug, string? DescriptionAr, decimal BasePrice,
    bool RequiresFileUpload, int MaxFileSizeMb, bool IsActive, List<ServiceOptionDto> Options
);

public record UpsertServiceDto(
    string ServiceNameAr, string ServiceSlug, string? DescriptionAr, decimal BasePrice,
    bool RequiresFileUpload, int MaxFileSizeMb, bool IsActive
);
