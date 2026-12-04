using System.Security.Claims;
using Joryta.Application.Common.Interfaces;
using Joryta.Application.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Joryta.Api.Controllers;

[ApiController]
[Route("api/v1/uploads")]
public class UploadsController : ControllerBase
{
    private readonly IFileStorageService _storageService;
    private readonly IFileValidationService _validationService;

    public UploadsController(IFileStorageService storageService, IFileValidationService validationService)
    {
        _storageService = storageService;
        _validationService = validationService;
    }

    [Authorize]
    [HttpPost]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<FileUploadResultDto>> UploadPrintFile(
        [FromForm] UploadPrintFileRequest request, CancellationToken cancellationToken)
    {
        if (!_validationService.IsValidFile(request.File, out var errorMessage))
            return BadRequest(new { message = errorMessage });

        // Owner is the authenticated user; request.UserId is ignored.
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        return Ok(await _storageService.SaveFileAsync(request.File, userId, cancellationToken));
    }

    // Left anonymous so <img>/<a href> can load files without an Authorization header.
    // File names contain a GUID and are not guessable.
    [AllowAnonymous]
    [HttpGet("files/{fileName}")]
    public async Task<IActionResult> GetFile(string fileName, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(fileName) || fileName != Path.GetFileName(fileName) || fileName.Contains(".."))
            return NotFound(new { message = "الملف غير موجود" });
        var stream = await _storageService.GetFileAsync(fileName, cancellationToken);
        if (stream == null)
            return NotFound(new { message = "الملف غير موجود" });

        var provider = new Microsoft.AspNetCore.StaticFiles.FileExtensionContentTypeProvider();
        if (!provider.TryGetContentType(fileName, out var contentType))
            contentType = "application/octet-stream";

        // Only plain images/PDF are rendered inline; anything else downloads, so an uploaded HTML/SVG can never run in our origin.
        var inline = contentType.StartsWith("image/") && contentType != "image/svg+xml" || contentType == "application/pdf";
        Response.Headers["X-Content-Type-Options"] = "nosniff";
        Response.Headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
        if (!inline) return File(stream, "application/octet-stream", fileName, enableRangeProcessing: true);
        return File(stream, contentType, enableRangeProcessing: true);
    }
}
