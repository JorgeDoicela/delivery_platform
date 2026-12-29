using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Delivery.Core.Common;
using Delivery.Features.Common.Handlers;
using FluentValidation;

namespace Delivery.Features.Tenants.TranslateContent;

public sealed class TranslateContentHandler : IHandler<TranslateContentCommand, Result<TranslateContentResponse>>
{
    private static readonly HttpClient SharedHttpClient = new()
    {
        Timeout = TimeSpan.FromSeconds(25)
    };

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly IValidator<TranslateContentCommand> _validator;

    public TranslateContentHandler(IValidator<TranslateContentCommand> validator)
    {
        _validator = validator;
    }

    public async Task<Result<TranslateContentResponse>> Handle(
        TranslateContentCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
        {
            return Result.Failure<TranslateContentResponse>(
                new Error("Translation.Validation", validation.Errors[0].ErrorMessage));
        }

        var targetLocale = LocaleHelper.Normalize(command.TargetLocale);
        var nonEmptyFields = command.Fields
            .Where(kv => !string.IsNullOrWhiteSpace(kv.Value))
            .ToDictionary(kv => kv.Key.Trim(), kv => kv.Value.Trim());

        if (nonEmptyFields.Count == 0)
        {
            return Result.Success(new TranslateContentResponse(
                targetLocale,
                new Dictionary<string, string>(),
                "none"));
        }

        var targetLanguageName = targetLocale == "en" ? "English" : "Spanish";
        var domainContext = string.IsNullOrWhiteSpace(command.Context)
            ? "restaurant storefront and menu catalog"
            : command.Context.Trim();

        var systemPrompt =
            $"You are a professional culinary and hospitality translator. Translate all JSON string values into natural, appetizing {targetLanguageName} for a {domainContext}. " +
            "Preserve proper brand names, numbers, and units. Return ONLY a valid JSON object with the exact same keys and translated string values. Do not add markdown fences or commentary.";
        var userPayload = JsonSerializer.Serialize(nonEmptyFields);

        var deepSeekKey = Environment.GetEnvironmentVariable("DEEPSEEK_API_KEY");
        if (!string.IsNullOrWhiteSpace(deepSeekKey))
        {
            var translated = await TryTranslateWithDeepSeekAsync(
                deepSeekKey,
                systemPrompt,
                userPayload,
                nonEmptyFields.Keys,
                cancellationToken);
            if (translated is not null)
            {
                return Result.Success(new TranslateContentResponse(targetLocale, translated, "deepseek"));
            }
        }

        var geminiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY");
        if (!string.IsNullOrWhiteSpace(geminiKey))
        {
            var translated = await TryTranslateWithGeminiAsync(
                geminiKey,
                systemPrompt,
                userPayload,
                nonEmptyFields.Keys,
                cancellationToken);
            if (translated is not null)
            {
                return Result.Success(new TranslateContentResponse(targetLocale, translated, "gemini"));
            }
        }

        return Result.Failure<TranslateContentResponse>(
            new Error(
                "Translation.ProviderUnavailable",
                "No hay un proveedor de traducción IA disponible o configurado en este momento. Puedes ingresar las traducciones manualmente."));
    }

    private static async Task<Dictionary<string, string>?> TryTranslateWithDeepSeekAsync(
        string apiKey,
        string systemPrompt,
        string userPayload,
        IEnumerable<string> expectedKeys,
        CancellationToken ct)
    {
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.deepseek.com/chat/completions");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

            var body = new
            {
                model = "deepseek-chat",
                temperature = 0.2,
                response_format = new { type = "json_object" },
                messages = new object[]
                {
                    new { role = "system", content = systemPrompt },
                    new { role = "user", content = userPayload }
                }
            };

            request.Content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
            using var response = await SharedHttpClient.SendAsync(request, ct);
            if (!response.IsSuccessStatusCode)
            {
                return null;
            }

            using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
            var content = doc.RootElement
                .GetProperty("choices")[0]
                .GetProperty("message")
                .GetProperty("content")
                .GetString();

            return ParseTranslatedJson(content, expectedKeys);
        }
        catch
        {
            return null;
        }
    }

    private static async Task<Dictionary<string, string>?> TryTranslateWithGeminiAsync(
        string apiKey,
        string systemPrompt,
        string userPayload,
        IEnumerable<string> expectedKeys,
        CancellationToken ct)
    {
        try
        {
            var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={Uri.EscapeDataString(apiKey)}";
            var body = new
            {
                contents = new object[]
                {
                    new
                    {
                        role = "user",
                        parts = new object[]
                        {
                            new { text = $"{systemPrompt}\n\nInput JSON:\n{userPayload}" }
                        }
                    }
                },
                generationConfig = new
                {
                    temperature = 0.2,
                    responseMimeType = "application/json"
                }
            };

            using var content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
            using var response = await SharedHttpClient.PostAsync(url, content, ct);
            if (!response.IsSuccessStatusCode)
            {
                return null;
            }

            using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
            var text = doc.RootElement
                .GetProperty("candidates")[0]
                .GetProperty("content")
                .GetProperty("parts")[0]
                .GetProperty("text")
                .GetString();

            return ParseTranslatedJson(text, expectedKeys);
        }
        catch
        {
            return null;
        }
    }

    private static Dictionary<string, string>? ParseTranslatedJson(string? raw, IEnumerable<string> expectedKeys)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        var cleaned = raw.Trim();
        if (cleaned.StartsWith("```", StringComparison.Ordinal))
        {
            var firstNewLine = cleaned.IndexOf('\n');
            var lastFence = cleaned.LastIndexOf("```", StringComparison.Ordinal);
            if (firstNewLine > 0 && lastFence > firstNewLine)
            {
                cleaned = cleaned[(firstNewLine + 1)..lastFence].Trim();
            }
        }

        var parsed = JsonSerializer.Deserialize<Dictionary<string, string>>(cleaned, JsonOptions);
        if (parsed is null || parsed.Count == 0)
        {
            return null;
        }

        var lookup = new Dictionary<string, string>(parsed, StringComparer.OrdinalIgnoreCase);
        var result = new Dictionary<string, string>();
        foreach (var key in expectedKeys)
        {
            if (lookup.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val))
            {
                result[key] = val.Trim();
            }
        }

        return result.Count > 0 ? result : null;
    }
}
