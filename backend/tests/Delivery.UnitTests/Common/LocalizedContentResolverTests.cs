using Delivery.Core.Common;
using Delivery.Features.Tenants.TranslateContent;
using Xunit;

namespace Delivery.UnitTests.Common;

public sealed class LocalizedContentResolverTests
{
    [Fact]
    public void Resolve_ReturnsTranslatedFieldForRequestedLocale()
    {
        var json = """{"en":{"name":"Grilled Chicken","description":"Served with fries"}}""";

        var nameEn = LocalizedContentResolver.Resolve(json, "name", "Pollo Asado", "en");
        var descEn = LocalizedContentResolver.Resolve(json, "description", "Con papas", "en");

        Assert.Equal("Grilled Chicken", nameEn);
        Assert.Equal("Served with fries", descEn);
    }

    [Fact]
    public void Resolve_FallsBackToBaseValueWhenTranslationMissing()
    {
        var json = """{"en":{"name":"Grilled Chicken"}}""";

        var descEn = LocalizedContentResolver.Resolve(json, "description", "Con papas fritas", "en");
        var nameEs = LocalizedContentResolver.Resolve(json, "name", "Pollo Asado", "es");

        Assert.Equal("Con papas fritas", descEn);
        Assert.Equal("Pollo Asado", nameEs);
    }

    [Fact]
    public void Serialize_DropsUnsupportedLocalesAndEmptyValues()
    {
        var input = new Dictionary<string, Dictionary<string, string>>
        {
            ["en"] = new() { ["name"] = "  Combo Family  ", ["description"] = "   " },
            ["zz"] = new() { ["name"] = "Invalid" }
        };

        var serialized = LocalizedContentResolver.Serialize(input);
        Assert.NotNull(serialized);

        var parsed = LocalizedContentResolver.Parse(serialized);
        Assert.Single(parsed);
        Assert.Equal("Combo Family", parsed["en"]["name"]);
        Assert.False(parsed["en"].ContainsKey("description"));
    }

    [Fact]
    public void TranslateContentValidator_RejectsUnsupportedLocaleAndEmptyFields()
    {
        var validator = new TranslateContentValidator();

        var invalidLocale = validator.Validate(new TranslateContentCommand(
            "zz",
            new Dictionary<string, string> { ["name"] = "Pollo" }));
        Assert.False(invalidLocale.IsValid);

        var emptyFields = validator.Validate(new TranslateContentCommand(
            "en",
            new Dictionary<string, string>()));
        Assert.False(emptyFields.IsValid);

        var valid = validator.Validate(new TranslateContentCommand(
            "en",
            new Dictionary<string, string> { ["name"] = "Pollo Asado" }));
        Assert.True(valid.IsValid);
    }
}
