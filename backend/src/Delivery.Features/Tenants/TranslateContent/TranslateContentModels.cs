namespace Delivery.Features.Tenants.TranslateContent;

public sealed record TranslateContentCommand(
    string TargetLocale,
    Dictionary<string, string> Fields,
    string? Context = null
);

public sealed record TranslateContentResponse(
    string TargetLocale,
    Dictionary<string, string> TranslatedFields,
    string Provider
);
