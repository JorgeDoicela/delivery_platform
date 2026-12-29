using Delivery.Core.Common;
using FluentValidation;

namespace Delivery.Features.Tenants.TranslateContent;

public sealed class TranslateContentValidator : AbstractValidator<TranslateContentCommand>
{
    public TranslateContentValidator()
    {
        RuleFor(x => x.TargetLocale)
            .NotEmpty()
            .Must(LocaleHelper.IsSupported)
            .WithMessage("El idioma destino no está soportado.");

        RuleFor(x => x.Fields)
            .NotNull()
            .Must(f => f is not null && f.Count > 0 && f.Count <= 20)
            .WithMessage("Debes enviar entre 1 y 20 campos para traducir.");

        RuleForEach(x => x.Fields)
            .Must(kv => !string.IsNullOrWhiteSpace(kv.Key) && (kv.Value?.Length ?? 0) <= 2000)
            .WithMessage("Cada campo debe tener una clave válida y un máximo de 2000 caracteres.");
    }
}
