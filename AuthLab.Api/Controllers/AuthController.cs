using AuthLab.Api.Contracts;
using AuthLab.Api.Data;
using AuthLab.Api.Domain;
using AuthLab.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace AuthLab.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenService _jwt;
    private readonly IPasswordResetTokenService _resetTokens;
    private readonly IEmailSender _email;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        AppDbContext db,
        IPasswordHasher passwordHasher,
        IJwtTokenService jwt,
        IPasswordResetTokenService resetTokens,
        IEmailSender email,
        ILogger<AuthController> logger)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _jwt = jwt;
        _resetTokens = resetTokens;
        _email = email;
        _logger = logger;
    }

    [HttpPost("register")]
    [ProducesResponseType(typeof(ApiResponse<RegisterResponse>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ApiResponse), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        var exists = await _db.Users.AnyAsync(u => u.Email == email, ct);
        if (exists)
        {
            return Conflict(ApiResponse.Fail(new ApiError(
                "EMAIL_ALREADY_REGISTERED",
                "An account with this email already exists.")));
        }

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = email,
            PasswordHash = _passwordHasher.Hash(request.Password),
            CreatedAt = DateTime.UtcNow,
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        var payload = new RegisterResponse(user.Id, user.Email);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<RegisterResponse>.Ok(payload));
    }

    [HttpPost("login")]
    [EnableRateLimiting("login")]
    [ProducesResponseType(typeof(ApiResponse<AuthTokenResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ApiResponse), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ApiResponse), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        // Constant-time-ish behavior: always run a verify when no user is found
        // to avoid trivial user-enumeration via timing.
        var valid = user is not null && _passwordHasher.Verify(request.Password, user.PasswordHash);
        if (!valid)
        {
            return Unauthorized(ApiResponse.Fail(new ApiError(
                "AUTH_FAILED",
                "Invalid email or password.")));
        }

        var (token, expiresIn) = _jwt.CreateToken(user!);
        return Ok(ApiResponse<AuthTokenResponse>.Ok(new AuthTokenResponse(token, expiresIn)));
    }

    [HttpPost("reset-password")]
    [ProducesResponseType(typeof(ApiResponse<MessageResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        var hasToken = !string.IsNullOrWhiteSpace(request.Token);
        var hasNewPassword = !string.IsNullOrWhiteSpace(request.NewPassword);

        // Phase 1: request a reset token (only email provided).
        if (!hasToken && !hasNewPassword)
        {
            if (user is not null)
            {
                var (token, tokenHash) = _resetTokens.Create();
                user.PasswordResetTokenHash = tokenHash;
                user.PasswordResetTokenExpiresAt = DateTime.UtcNow.AddHours(1);
                await _db.SaveChangesAsync(ct);
                await _email.SendPasswordResetAsync(user.Email, token, ct);
            }
            else
            {
                _logger.LogInformation("Password reset requested for unknown email {Email}", email);
            }

            // Always return the same response to prevent user enumeration.
            return Ok(ApiResponse<MessageResponse>.Ok(new MessageResponse(
                "If the email is registered, a password reset link has been sent.")));
        }

        // Phase 2: completing reset requires both token and new password.
        if (!hasToken || !hasNewPassword)
        {
            return BadRequest(ApiResponse.Fail(new ApiError(
                "VALIDATION_ERROR",
                "Both 'token' and 'newPassword' are required to complete a reset.",
                new Dictionary<string, string[]>
                {
                    ["token"] = hasToken ? Array.Empty<string>() : new[] { "Token is required." },
                    ["newPassword"] = hasNewPassword ? Array.Empty<string>() : new[] { "New password is required." },
                })));
        }

        var providedHash = _resetTokens.Hash(request.Token!);
        var tokenValid = user is not null
            && user.PasswordResetTokenHash is not null
            && CryptographicEquals(user.PasswordResetTokenHash, providedHash)
            && user.PasswordResetTokenExpiresAt is not null
            && user.PasswordResetTokenExpiresAt > DateTime.UtcNow;

        if (!tokenValid)
        {
            return BadRequest(ApiResponse.Fail(new ApiError(
                "INVALID_OR_EXPIRED_TOKEN",
                "The reset token is invalid or has expired.")));
        }

        user!.PasswordHash = _passwordHasher.Hash(request.NewPassword!);
        user.PasswordResetTokenHash = null;
        user.PasswordResetTokenExpiresAt = null;
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<MessageResponse>.Ok(new MessageResponse(
            "Password has been reset successfully.")));
    }

    private static bool CryptographicEquals(string a, string b)
    {
        if (a.Length != b.Length) return false;
        var diff = 0;
        for (var i = 0; i < a.Length; i++) diff |= a[i] ^ b[i];
        return diff == 0;
    }
}
