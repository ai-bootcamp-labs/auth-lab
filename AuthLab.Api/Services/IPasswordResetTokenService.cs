using System.Security.Cryptography;
using System.Text;

namespace AuthLab.Api.Services;

public interface IPasswordResetTokenService
{
    /// <summary>Creates a fresh URL-safe token and its SHA-256 hash for storage.</summary>
    (string Token, string TokenHash) Create();
    string Hash(string token);
}

public class PasswordResetTokenService : IPasswordResetTokenService
{
    public (string Token, string TokenHash) Create()
    {
        var bytes = RandomNumberGenerator.GetBytes(32);
        var token = Base64UrlEncode(bytes);
        return (token, Hash(token));
    }

    public string Hash(string token)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(hash);
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
