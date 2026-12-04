namespace Joryta.Application.Dtos;

public record UploadProofDto(
    string OrderCustomItemId,
    string DigitalProofUrl,
    string AdminUserId,
    string? Notes
);

public record ApproveProofDto(
    string OrderCustomItemId,
    string CustomerUserId
);

public record RejectProofDto(
    string OrderCustomItemId,
    string CustomerUserId,
    string RejectionReason
);

public record ProofStatusResponseDto(
    string OrderCustomItemId,
    string OrderId,
    int OrderNumber,
    string UploadedFileUrl,
    string? DigitalProofUrl,
    bool ProofApproved,
    DateTime? ProofApprovedAt,
    string OrderStatus,
    string Message
);