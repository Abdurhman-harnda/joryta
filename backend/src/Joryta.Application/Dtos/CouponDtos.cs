namespace Joryta.Application.Dtos;

public record ValidateCouponDto(string Code, decimal Subtotal);
public record CouponCheckDto(bool Valid, decimal Discount, string? Message);

public record AdminCouponDto(
    string Id, string Code, string DiscountType, decimal Value, decimal MinSubtotal, int? MaxUses, int UsedCount,
    string? UserId, string? CustomerName, string? CustomerPhone, DateTime? ExpiresAt, bool IsActive, string? Note, DateTime CreatedAt);

public record UpsertCouponDto(
    string Code, string DiscountType, decimal Value, decimal MinSubtotal, int? MaxUses,
    string? UserId, DateTime? ExpiresAt, bool IsActive, string? Note);

public record AdminCustomerDto(
    string Id, string FullName, string PhoneNumber, string? Email, string Role, bool IsActive, DateTime CreatedAt,
    int OrdersCount, int CancelledCount, decimal TotalSpent, decimal AvgOrder, DateTime? LastOrderAt, int RequestsCount);

public record AdminCustomerDetailDto(
    AdminCustomerDto Customer, List<AdminCustomerOrderDto> Orders, List<ProjectRequestDto> Requests, List<AdminCouponDto> Coupons);

public record AdminCustomerOrderDto(string Id, int OrderNumber, string Status, decimal TotalAmount, string? PaymentMethod, DateTime CreatedAt);

public record AdminAlertsDto(int PendingOrders, int LatestOrderNumber, DateTime? LatestOrderAt, int PendingRequests);
