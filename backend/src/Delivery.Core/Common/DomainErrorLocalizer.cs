namespace Delivery.Core.Common;

/// <summary>
/// Catálogo centralizado de localización bilingüe (es/en) para respuestas de error RFC 7807
/// y códigos de error de dominio (<see cref="Error"/>), preservando intactos los códigos estables.
/// </summary>
public static class DomainErrorLocalizer
{
    private static readonly Dictionary<string, string> EnglishMessages = new(StringComparer.OrdinalIgnoreCase)
    {
        // Auth
        ["Auth.InvalidCredentials"] = "The email address or password is incorrect.",
        ["Auth.UserInactive"] = "This user account is inactive or disabled.",
        ["Auth.TenantInactive"] = "The business associated with this account is currently suspended.",
        ["Auth.InvalidRefreshToken"] = "The refresh token is invalid, expired, or has been revoked.",
        ["Auth.UserNotFound"] = "The requested user was not found.",
        ["Auth.TenantNotFound"] = "Could not resolve the active business for authentication.",
        ["Auth.EmailAlreadyRegistered"] = "This email address is already registered.",
        ["Auth.InvalidGoogleToken"] = "The Google authentication token is invalid or has expired.",
        ["Auth.GoogleEmailNotVerified"] = "This Google account does not have a verified email address.",
        ["Auth.InvalidOrExpiredResetToken"] = "The password reset link or token is invalid, expired, or has already been used.",
        ["Auth.InvalidOrExpiredVerificationToken"] = "The verification link or token is invalid, expired, or has already been used.",
        ["Auth.EmailAlreadyVerified"] = "This email address has already been verified.",
        ["Auth.PasskeyChallengeExpired"] = "The biometric authentication challenge has expired or is invalid. Please try again.",
        ["Auth.PasskeyVerificationFailed"] = "Cryptographic verification of the passkey failed.",
        ["Auth.PasskeyNotFound"] = "No valid passkey was found for this account.",
        ["Auth.PasskeyAlreadyRegistered"] = "This device or authenticator is already registered to your account.",
        ["Auth.PasskeyCloneDetected"] = "Security alert: a signature counter discrepancy was detected on this device. Access was denied.",
        ["Auth.PasskeyNotBelongsToUser"] = "The specified passkey does not belong to the current user.",
        ["Auth.UnauthorizedTenant"] = "The user is not authorized to operate in the selected business.",
        ["Auth.WebAuthnUserVerificationFailed"] = "Biometric verification was not completed on your device.",
        ["Auth.WebAuthnOriginMismatch"] = "The request origin does not match the authorized platform domain.",
        ["Auth.WebAuthnVerificationFailed"] = "Could not verify biometrics on this device. Please try again.",
        ["Auth.InvalidOtpCode"] = "The verification code is invalid or has expired.",
        ["Auth.OtpRateLimitExceeded"] = "Too many attempts. Please wait a few minutes before requesting a new code.",
        ["Auth.InvalidPhoneNumber"] = "The provided phone number format is invalid.",
        ["Auth.WhatsAppDeliveryFailed"] = "Could not send the WhatsApp message at this time. Try signing in using the direct WhatsApp button.",
        ["Auth.WhatsAppBotNotConfigured"] = "WhatsApp channel is not configured for this business.",
        ["Auth.InvalidOrExpiredMagicLink"] = "The WhatsApp sign-in link is invalid, expired, or has already been used.",
        ["Auth.StaffMustUsePasswordLogin"] = "Operational and administrative accounts must sign in with email and password.",

        // Orders & Delivery
        ["Orders.SlotCapacityExceeded"] = "The kitchen has reached maximum order capacity for the current time slot. Please try again shortly.",
        ["Orders.OutsideCoverage"] = "The delivery address is outside our delivery coverage area.",
        ["Orders.NotFound"] = "The requested order was not found.",
        ["Orders.InvalidTransition"] = "The requested order status transition is not allowed.",
        ["Orders.NotPendingValidation"] = "The order is not pending transfer validation.",
        ["Orders.EmptyItems"] = "The order must include at least one valid product.",

        // Catalog, Branches & Tenants
        ["Branch.NotFound"] = "Branch not found or inactive.",
        ["Catalog.ProductNotFound"] = "The requested product does not exist in the current store catalog.",
        ["Tenant.NotResolved"] = "Could not resolve the active business context.",
        ["Tenant.NotFound"] = "The requested business was not found or is inactive.",
        ["Tenant.DuplicateSlug"] = "This business slug is already registered.",
        ["Tenant.DuplicateTaxId"] = "This Tax ID is already registered.",
        ["Tenant.DuplicateAdminEmail"] = "This administrator email is already assigned to another user.",
        ["Tenant.DuplicateCustomDomain"] = "This custom domain is already linked to another business.",

        // Account & WebAuthn
        ["Account.PhoneRequired"] = "You must add a phone number to your profile to enable WhatsApp.",
        ["WebAuthn.InvalidName"] = "The passkey name cannot be empty.",

        // Email
        ["Email.NoRecipients"] = "The email message must include at least one valid recipient.",
        ["Email.EmptySubject"] = "The email subject cannot be empty.",
        ["Email.EmptyBody"] = "The email message must include HTML or plain text content.",

        // DineIn / Table Service
        ["DineIn.Disabled"] = "Table service is not enabled for this branch.",
        ["DineIn.TableNotFound"] = "The requested dining table was not found or is inactive.",
        ["DineIn.TableOccupied"] = "This dining table already has an open order.",
        ["DineIn.DuplicateTableName"] = "A table with that name already exists in this branch.",
        ["DineIn.OrderClosed"] = "This table order is already closed.",
        ["DineIn.ItemNotFound"] = "The requested item does not belong to this table order.",
        ["DineIn.ItemAlreadyPaid"] = "Cannot cancel an item that already has payments applied.",
        ["DineIn.Overpayment"] = "The payment amount exceeds the remaining balance due.",
        ["DineIn.InsufficientCash"] = "The cash received is less than the amount to charge."
    };

    public static string ResolveDetail(Error error, string? locale = null)
    {
        var effectiveLocale = LocaleHelper.Normalize(locale ?? LocaleHelper.ResolveCurrentRequestLocale());
        if (string.Equals(effectiveLocale, "en", StringComparison.OrdinalIgnoreCase) &&
            EnglishMessages.TryGetValue(error.Code, out var localized))
        {
            return localized;
        }

        return error.Message;
    }

    public static string ResolveStatusTitle(int statusCode, string? locale = null)
    {
        var effectiveLocale = LocaleHelper.Normalize(locale ?? LocaleHelper.ResolveCurrentRequestLocale());
        if (string.Equals(effectiveLocale, "en", StringComparison.OrdinalIgnoreCase))
        {
            return statusCode switch
            {
                400 => "Bad Request",
                401 => "Unauthorized",
                403 => "Forbidden",
                404 => "Not Found",
                409 => "Conflict",
                422 => "Unprocessable Entity",
                429 => "Too Many Requests",
                _ => "An error occurred processing the request"
            };
        }

        return statusCode switch
        {
            400 => "Solicitud inválida",
            401 => "No autorizado",
            403 => "Acceso denegado",
            404 => "Recurso no encontrado",
            409 => "Conflicto de estado",
            422 => "Entidad no procesable",
            429 => "Demasiadas solicitudes",
            _ => "Ocurrió un error al procesar la solicitud"
        };
    }
}
