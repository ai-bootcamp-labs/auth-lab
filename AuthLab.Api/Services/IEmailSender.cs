namespace AuthLab.Api.Services;

public interface IEmailSender
{
    Task SendPasswordResetAsync(string toEmail, string resetToken, CancellationToken ct = default);
}

/// <summary>
/// Development-only email sender that logs the reset token instead of sending real mail.
/// Replace with SMTP/SendGrid/etc. in production.
/// </summary>
public class LoggingEmailSender : IEmailSender
{
    private readonly ILogger<LoggingEmailSender> _logger;

    public LoggingEmailSender(ILogger<LoggingEmailSender> logger)
    {
        _logger = logger;
    }

    public Task SendPasswordResetAsync(string toEmail, string resetToken, CancellationToken ct = default)
    {
        _logger.LogInformation(
            "[DEV] Password reset requested for {Email}. Token: {Token}",
            toEmail, resetToken);
        return Task.CompletedTask;
    }
}
