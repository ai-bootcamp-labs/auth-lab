# AuthLab.Api

Production-ready JWT authentication API built with **.NET 8**, **EF Core**, and **PostgreSQL**.

## Features
- Email-based registration & login
- BCrypt password hashing (work factor **12**)
- JWT access tokens (HS256, **24h** expiry)
- Login rate limiting: **5 attempts/hour per IP** → `429`
- Password reset via email (token hashed at rest, 1h expiry)
- Consistent envelope: `{ success, data }` / `{ success, error: { code, message, details? } }`

## Project layout
```
AuthLab.Api/
  Configuration/JwtOptions.cs
  Contracts/        # DTOs + envelope
  Controllers/AuthController.cs
  Data/AppDbContext.cs
  Domain/User.cs
  Filters/ValidationFilter.cs
  Services/         # IPasswordHasher, IJwtTokenService, IPasswordResetTokenService, IEmailSender
  Program.cs
```

## Configuration

`appsettings.json` ships with safe-but-replaceable defaults. **Override these in production** via environment variables or user-secrets:

```bash
dotnet user-secrets init
dotnet user-secrets set "Jwt:SigningKey" "<at-least-32-char-random-string>"
dotnet user-secrets set "ConnectionStrings:Postgres" "Host=...;Database=...;Username=...;Password=..."
```

The app refuses to start if `Jwt:SigningKey` is shorter than 32 characters.

## Database setup

Install the EF tooling (once) and create the initial migration / database:

```bash
dotnet tool install --global dotnet-ef
cd AuthLab.Api
dotnet ef migrations add InitialCreate
dotnet ef database update
```

## Run

```bash
dotnet run --project AuthLab.Api
```

Swagger UI is available at `https://localhost:<port>/swagger` in Development.

## Endpoints

### `POST /api/auth/register`
Request:
```json
{ "email": "user@example.com", "password": "Passw0rd!" }
```
- **201 Created** → `{ success: true, data: { userId, email } }`
- **400** validation errors with field details
- **409** `EMAIL_ALREADY_REGISTERED`

### `POST /api/auth/login`
Request:
```json
{ "email": "user@example.com", "password": "Passw0rd!" }
```
- **200 OK** → `{ success: true, data: { token, expiresIn } }` (`expiresIn` = seconds)
- **400** validation errors
- **401** `AUTH_FAILED` — `"Invalid email or password."`
- **429** `RATE_LIMIT_EXCEEDED` — `"Too many attempts. Try again in 1 hour."`

### `POST /api/auth/reset-password`
Two-phase flow on the same endpoint:

**1. Request a token** (only `email`):
```json
{ "email": "user@example.com" }
```
- **200 OK** with a generic message (no user enumeration). The token is sent via `IEmailSender` (logged in development).

**2. Complete the reset** (`email`, `token`, `newPassword`):
```json
{ "email": "user@example.com", "token": "...", "newPassword": "NewPass1!" }
```
- **200 OK** on success
- **400** `INVALID_OR_EXPIRED_TOKEN`

## Production checklist
- Replace `LoggingEmailSender` with a real provider (SMTP, SendGrid, Azure Communication Services, etc.)
- Run behind HTTPS with HSTS; keep `RequireHttpsMetadata = true` (default outside Development)
- Store `Jwt:SigningKey` in a secrets manager (Azure Key Vault, AWS Secrets Manager, etc.)
- Enable centralized logging & monitoring; consider distributed rate-limiter (Redis) when scaling out
