using Microsoft.AspNetCore.Http;

namespace Joryta.Application.Dtos;

public class UploadPrintFileRequest
{
    public required IFormFile File { get; set; }
    public string? UserId { get; set; }
}