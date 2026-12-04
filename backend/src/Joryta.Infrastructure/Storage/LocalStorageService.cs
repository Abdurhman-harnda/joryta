using Joryta.Application.Common.Interfaces;
using Joryta.Application.Dtos;
using Joryta.Application.Options;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;

namespace Joryta.Infrastructure.Storage;

public class LocalStorageService : IFileStorageService
{
    private readonly FileStorageOptions _options;
    private readonly string _targetFolderPath;

    public LocalStorageService(IWebHostEnvironment environment, IOptions<FileStorageOptions> options)
    {
        _options = options.Value;
        _targetFolderPath = Path.Combine(environment.ContentRootPath, _options.LocalStoragePath);

        if (!Directory.Exists(_targetFolderPath))
        {
            Directory.CreateDirectory(_targetFolderPath);
        }
    }

    // Resolves a stored name to a path that is guaranteed to stay inside the uploads folder.
    private string? SafePath(string storedFileName)
    {
        if (string.IsNullOrWhiteSpace(storedFileName) || storedFileName != Path.GetFileName(storedFileName)) return null;
        var root = Path.GetFullPath(_targetFolderPath) + Path.DirectorySeparatorChar;
        var full = Path.GetFullPath(Path.Combine(_targetFolderPath, storedFileName));
        return full.StartsWith(root, StringComparison.Ordinal) ? full : null;
    }

    public async Task<FileUploadResultDto> SaveFileAsync(IFormFile file, string userId, CancellationToken cancellationToken = default)
    {
        var fileId = Guid.NewGuid().ToString("N");
        var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();
        var storedFileName = $"{userId}_{fileId}{fileExtension}";
        var destinationPath = Path.Combine(_targetFolderPath, storedFileName);

        await using var stream = new FileStream(destinationPath, FileMode.Create, FileAccess.Write, FileShare.None, 8192, useAsync: true);
        await file.CopyToAsync(stream, cancellationToken);

        return new FileUploadResultDto(
            FileId: fileId,
            OriginalFileName: Path.GetFileName(file.FileName),
            StoredFileName: storedFileName,
            ContentType: file.ContentType,
            SizeInBytes: file.Length,
            FileUrl: $"/api/v1/uploads/files/{storedFileName}",
            UploadedAtUtc: DateTime.UtcNow
        );
    }

    public Task<Stream?> GetFileAsync(string storedFileName, CancellationToken cancellationToken = default)
    {
        var filePath = SafePath(storedFileName);
        if (filePath == null || !File.Exists(filePath)) return Task.FromResult<Stream?>(null);

        var stream = new FileStream(filePath, FileMode.Open, FileAccess.Read, FileShare.Read, 8192, useAsync: true);
        return Task.FromResult<Stream?>(stream);
    }

    public Task<bool> DeleteFileAsync(string storedFileName, CancellationToken cancellationToken = default)
    {
        var filePath = SafePath(storedFileName);
        if (filePath != null && File.Exists(filePath))
        {
            File.Delete(filePath);
            return Task.FromResult(true);
        }
        return Task.FromResult(false);
    }
}