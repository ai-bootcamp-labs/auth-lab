namespace AuthLab.Api.Contracts;

public record ApiError(string Code, string Message, IReadOnlyDictionary<string, string[]>? Details = null);

public record ApiResponse<T>(bool Success, T? Data = default, ApiError? Error = null)
{
    public static ApiResponse<T> Ok(T data) => new(true, data, null);
    public static ApiResponse<T> Fail(ApiError error) => new(false, default, error);
}

public record ApiResponse(bool Success, object? Data = null, ApiError? Error = null)
{
    public static ApiResponse Ok(object? data = null) => new(true, data, null);
    public static ApiResponse Fail(ApiError error) => new(false, null, error);
}
