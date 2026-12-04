namespace Joryta.Domain.Enums;

public enum OrderStatus
{
    PendingPayment,
    PendingProofApproval,
    InProduction,
    ReadyForShipping,
    Shipped,
    Completed,
    Cancelled
}