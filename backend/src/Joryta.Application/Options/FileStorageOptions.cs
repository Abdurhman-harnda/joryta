namespace Joryta.Application.Options;

public class FileStorageOptions
{
    public const string SectionName = "FileStorage";

    public string StorageProvider { get; set; } = "Local"; // "Local" or "S3"
    public string LocalStoragePath { get; set; } = "Uploads/PrintFiles";
    public long MaxFileSizeBytes { get; set; } = 50 * 1024 * 1024; // 50 MB
    public string[] AllowedExtensions { get; set; } = [".pdf", ".jpg", ".jpeg", ".png", ".zip"];

    // S3 Cloud Configuration
    public string S3BucketName { get; set; } = "joryta-print-uploads";
    public string Region { get; set; } = "me-central-1"; // Saudi AWS Region (Riyadh)
}