using Microsoft.AspNetCore.Http;

namespace Joryta.Application.Common.Interfaces;

public interface IFileValidationService
{
    bool IsValidFile(IFormFile file, out string errorMessage);
}