namespace Joryta.Application.Dtos;

public record CreateProjectRequestDto(string RequestType, string Title, string Details, DateTime? Deadline, string? FileUrl);

public record ProjectRequestDto(
    string Id, string RequestType, string Title, string Details, DateTime? Deadline, string? FileUrl,
    string Status, decimal? QuotedPrice, string? AdminNote, DateTime CreatedAt, DateTime UpdatedAt);

public record AdminProjectRequestDto(
    string Id, string UserId, string? CustomerName, string? CustomerPhone, string RequestType, string Title, string Details,
    DateTime? Deadline, string? FileUrl, string Status, decimal? QuotedPrice, string? AdminNote, DateTime CreatedAt, DateTime UpdatedAt);

public record UpdateProjectRequestDto(string Status, decimal? QuotedPrice, string? AdminNote);

public record AdminCategoryDto(int Id, string NameAr, string NameEn, string Slug, int DisplayOrder, bool IsActive, int ProductCount);
public record UpsertCategoryDto(string NameAr, string NameEn, string Slug, int DisplayOrder, bool IsActive);
