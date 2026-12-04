using Amazon.S3;
using Amazon.S3.Model;
using Joryta.Application.Common.Interfaces;
using Joryta.Application.Dtos;
using Joryta.Application.Options;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;

namespace Joryta.Infrastructure.Storage;

public class S3StorageService : IFileStorageService
{
    private readonly IAmazonS3 _s3Client;
    private readonly FileStorageOptions _options;

    public S3StorageService(IAmazonS3 s3Client, IOptions<FileStorageOptions> options)
    {
        _s3Client = s3Client;
        _options = options.Value;
    }

    public async Task<FileUploadResultDto> SaveFileAsync(IFormFile file, string userId, CancellationToken cancellationToken = default)
    {
        var fileId = Guid.NewGuid().ToString("N");
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        var storedKey = $"customer-uploads/{userId}/{fileId}{extension}";

        await using var stream = file.OpenReadStream();
        var putRequest = new PutObjectRequest
        {
            BucketName = _options.S3BucketName,
            Key = storedKey,
            InputStream = stream,
            ContentType = file.ContentType
        };

        await _s3Client.PutObjectAsync(putRequest, cancellationToken);

        return new FileUploadResultDto(
            FileId: fileId,
            OriginalFileName: Path.GetFileName(file.FileName),
            StoredFileName: storedKey,
            ContentType: file.ContentType,
            SizeInBytes: file.Length,
            FileUrl: $"https://{_options.S3BucketName}.s3.{_options.Region}.amazonaws.com/{storedKey}",
            UploadedAtUtc: DateTime.UtcNow
        );
    }

    public async Task<Stream?> GetFileAsync(string storedFileName, CancellationToken cancellationToken = default)
    {
        try
        {
            var response = await _s3Client.GetObjectAsync(_options.S3BucketName, storedFileName, cancellationToken);
            return response.ResponseStream;
        }
        catch (AmazonS3Exception)
        {
            return null;
        }
    }

    public async Task<bool> DeleteFileAsync(string storedFileName, CancellationToken cancellationToken = default)
    {
        try
        {
            await _s3Client.DeleteObjectAsync(_options.S3BucketName, storedFileName, cancellationToken);
            return true;
        }
        catch (AmazonS3Exception)
        {
            return false;
        }
    }
}