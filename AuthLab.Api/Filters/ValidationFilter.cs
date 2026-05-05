using AuthLab.Api.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace AuthLab.Api.Filters;

public static class ValidationProblemFactory
{
    public static IActionResult Build(ActionContext context)
    {
        var details = context.ModelState
            .Where(kvp => kvp.Value is { Errors.Count: > 0 })
            .ToDictionary(
                kvp => ToCamelCase(kvp.Key),
                kvp => kvp.Value!.Errors.Select(e => e.ErrorMessage).ToArray());

        var error = new ApiError(
            Code: "VALIDATION_ERROR",
            Message: "One or more fields are invalid.",
            Details: details);

        return new BadRequestObjectResult(ApiResponse.Fail(error));
    }

    private static string ToCamelCase(string s)
    {
        if (string.IsNullOrEmpty(s)) return s;
        // Strip leading "$." for top-level body errors and camelCase first segment
        var name = s.Replace("$.", string.Empty);
        var parts = name.Split('.');
        for (var i = 0; i < parts.Length; i++)
        {
            if (parts[i].Length == 0) continue;
            parts[i] = char.ToLowerInvariant(parts[i][0]) + parts[i][1..];
        }
        return string.Join('.', parts);
    }
}
