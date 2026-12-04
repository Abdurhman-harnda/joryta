namespace Joryta.Domain.Entities;

// Custom requests that need approval/quote first: university projects, 3D models (مجسمات), special jobs.
public class ProjectRequest
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string UserId { get; set; } = null!;
    public string RequestType { get; set; } = "project";   // project | model | other
    public string Title { get; set; } = null!;
    public string Details { get; set; } = null!;
    public DateTime? Deadline { get; set; }
    public string? FileUrl { get; set; }
    public string Status { get; set; } = "pending";         // pending | quoted | approved | rejected | in_progress | completed | cancelled
    public decimal? QuotedPrice { get; set; }
    public string? AdminNote { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
