using Joryta.Application.Dtos;

namespace Joryta.Application.Common.Interfaces;

public interface IProofService
{
    Task<ProofStatusResponseDto> UploadDigitalProofAsync(UploadProofDto dto, CancellationToken ct = default);
    Task<ProofStatusResponseDto> ApproveProofAsync(ApproveProofDto dto, CancellationToken ct = default);
    Task<ProofStatusResponseDto> RejectProofAsync(RejectProofDto dto, CancellationToken ct = default);
    Task<ProofStatusResponseDto?> GetProofStatusAsync(string customItemId, CancellationToken ct = default);
}