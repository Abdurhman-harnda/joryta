using Microsoft.AspNetCore.Http;
using Joryta.Application.Dtos;

namespace Joryta.Application.Common.Interfaces;

public interface IFileStorageService
{
    Task<FileUploadResultDto> SaveFileAsync(IFormFile file, string userId, CancellationToken cancellationToken = default);
    Task<Stream?> GetFileAsync(string storedFileName, CancellationToken cancellationToken = default);
    Task<bool> DeleteFileAsync(string storedFileName, CancellationToken cancellationToken = default);
}