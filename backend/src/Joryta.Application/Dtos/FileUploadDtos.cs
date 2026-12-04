namespace Joryta.Application.Dtos;

public record FileUploadResultDto(
    string FileId,
    string OriginalFileName,
    string StoredFileName,
    string ContentType,
    long SizeInBytes,
    string FileUrl,
    DateTime UploadedAtUtc
);