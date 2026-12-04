namespace Joryta.Application.Dtos;

public record ReviewDto(string Id, string Name, int Rating, string? Comment, DateTime CreatedAt);
public record ReviewSummaryDto(double Average, int Count, int[] Stars, List<ReviewDto> Items, bool CanReview, bool AlreadyReviewed);
public record CreateReviewDto(int Rating, string? Comment);
public record AdminReviewDto(string Id, string ProductId, string ProductTitle, string CustomerName, int Rating, string? Comment, bool IsApproved, DateTime CreatedAt);
public record ForgotPasswordDto(string Email);
public record ResetPasswordDto(string Token, string Password);
