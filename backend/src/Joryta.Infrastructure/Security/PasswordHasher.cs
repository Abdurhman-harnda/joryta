using System.Security.Cryptography;
using Joryta.Application.Common.Interfaces;

namespace Joryta.Infrastructure.Security;

/// PBKDF2-SHA256. New hashes: "iterations.salt.hash" (600,000 iterations, OWASP 2023+).
/// Old hashes "salt.hash" (100,000 iterations) still verify, so existing accounts keep working.
public class PasswordHasher : IPasswordHasher
{
    private const int Iterations = 600_000;
    private const int LegacyIterations = 100_000;

    public string HashPassword(string password)
    {
        byte[] salt = RandomNumberGenerator.GetBytes(16);
        byte[] hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, 32);
        return $"{Iterations}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
    }

    public bool VerifyPassword(string password, string passwordHash)
    {
        try
        {
            var parts = passwordHash.Split('.');
            int iterations; string saltB64, hashB64;
            if (parts.Length == 3 && int.TryParse(parts[0], out iterations) && iterations is >= 100_000 and <= 5_000_000) { saltB64 = parts[1]; hashB64 = parts[2]; }
            else if (parts.Length == 2) { iterations = LegacyIterations; saltB64 = parts[0]; hashB64 = parts[1]; }
            else return false;

            byte[] salt = Convert.FromBase64String(saltB64);
            byte[] hash = Convert.FromBase64String(hashB64);
            byte[] input = Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA256, hash.Length);
            return CryptographicOperations.FixedTimeEquals(hash, input);
        }
        catch (FormatException) { return false; }
    }
}
