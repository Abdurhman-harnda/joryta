using Joryta.Application.Common.Interfaces;
using Joryta.Application.Options;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;

namespace Joryta.Infrastructure.Services;

public class FileValidationService : IFileValidationService
{
    private static readonly Dictionary<string, List<byte[]>> FileSignatures = new()
    {
        { ".pdf", new List<byte[]> { new byte[] { 0x25, 0x50, 0x44, 0x46 } } }, // %PDF
        { ".jpg", new List<byte[]> { new byte[] { 0xFF, 0xD8, 0xFF } } },
        { ".jpeg", new List<byte[]> { new byte[] { 0xFF, 0xD8, 0xFF } } },
        { ".png", new List<byte[]> { new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A } } },
        { ".zip", new List<byte[]> { new byte[] { 0x50, 0x4B, 0x03, 0x04 } } }
    };

    private readonly FileStorageOptions _options;

    public FileValidationService(IOptions<FileStorageOptions> options)
    {
        _options = options.Value;
    }

    public bool IsValidFile(IFormFile file, out string errorMessage)
    {
        errorMessage = string.Empty;

        if (file == null || file.Length == 0)
        {
            errorMessage = "الملف المرفوع فارغ";
            return false;
        }

        if (file.Length > _options.MaxFileSizeBytes)
        {
            errorMessage = $"حجم الملف يتجاوز الحد المسموح به ({_options.MaxFileSizeBytes / (1024 * 1024)} ميجابايت)";
            return false;
        }

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (string.IsNullOrEmpty(ext) || !_options.AllowedExtensions.Contains(ext))
        {
            errorMessage = $"صيغة الملف غير مدعومة. الصيغ المسموحة: {string.Join(", ", _options.AllowedExtensions)}";
            return false;
        }

        // Magic bytes validation
        using var reader = new BinaryReader(file.OpenReadStream());
        var maxBytes = FileSignatures[ext].Max(sig => sig.Length);
        var headerBytes = reader.ReadBytes(maxBytes);

        var isHeaderMatch = FileSignatures[ext].Any(signature =>
            headerBytes.Take(signature.Length).SequenceEqual(signature));

        if (!isHeaderMatch)
        {
            errorMessage = "محتوى الملف غير مطابق للامتداد المكتوب. يرجى التأكد من سلامة الملف";
            return false;
        }

        return true;
    }
}