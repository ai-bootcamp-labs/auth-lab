using AuthLab.Api.Domain;

namespace AuthLab.Api.Services;

public interface IJwtTokenService
{
    /// <summary>Generates a signed JWT and returns (token, expiresInSeconds).</summary>
    (string Token, int ExpiresInSeconds) CreateToken(User user);
}
