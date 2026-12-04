namespace Joryta.Application.Dtos;

// Prices and user identity are NOT accepted from the client anymore:
// the server reads the user from the JWT and computes every price itself.
public record CreateStandardItemDto(
    string ProductId,
    int Quantity,
    string? CustomNotes,
    List<int>? OptionIds = null   // product options picked on the product page (colour, wrap, gifts…)
);

public record CreateCustomItemDto(
    int ServiceId,
    string UploadedFileUrl,
    List<int> SelectedOptionIds,
    int Quantity,
    string? Notes = null   // personalisation text (names, class, message…) — stored inside the item's specifications
);

public record CreateOrderRequestDto(
    string? AddressId,
    string PaymentMethod,
    List<CreateStandardItemDto> StandardItems,
    List<CreateCustomItemDto> CustomItems,
    string? CouponCode = null
);

public record OrderStandardItemDto(string Id, string? ProductId, string? ProductTitle, int Quantity, decimal UnitPrice, string? CustomNotes);

public record OrderCustomItemDto(
    string Id,
    int? ServiceId,
    string? ServiceName,
    string UploadedFileUrl,
    string? DigitalProofUrl,
    bool ProofApproved,
    DateTime? ProofApprovedAt,
    string SpecificationsJson,
    decimal UnitPrice,
    int Quantity
);

public record OrderDto(
    string Id,
    int OrderNumber,
    string Status,
    decimal Subtotal,
    decimal ShippingFee,
    decimal TotalAmount,
    string? PaymentMethod,
    DateTime CreatedAt,
    string? DeliveryAddress,
    List<OrderStandardItemDto> StandardItems,
    List<OrderCustomItemDto> CustomItems
);
