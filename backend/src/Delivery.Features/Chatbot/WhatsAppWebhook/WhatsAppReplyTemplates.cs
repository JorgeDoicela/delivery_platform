using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using Delivery.Core.Common;
using Delivery.Core.Domain.Enums;

namespace Delivery.Features.Chatbot.WhatsAppWebhook;

/// <summary>
/// Catálogo bilingüe (es/en) de respuestas determinísticas y detección ligera de idioma
/// para el canal operativo de WhatsApp.
/// </summary>
internal static partial class WhatsAppReplyTemplates
{
    public static string DetectLocale(string? text, string? fallbackLocale = null)
    {
        if (!string.IsNullOrWhiteSpace(text))
        {
            if (EnglishSignalRegex().IsMatch(text) && !SpanishSignalRegex().IsMatch(text))
            {
                return "en";
            }

            if (SpanishSignalRegex().IsMatch(text))
            {
                return "es";
            }
        }

        return LocaleHelper.Normalize(fallbackLocale);
    }

    public static string UnsupportedMedia(string? contactName, string locale)
    {
        var greeting = FormatContactName(contactName);
        return locale == "en"
            ? $"Hello{greeting}. At the moment I can only process text messages or delivery locations. How can I help you today?"
            : $"Hola{greeting}. En este momento solo puedo procesar mensajes de texto o ubicaciones satelitales para entrega. ¿En qué puedo ayudarte hoy?";
    }

    public static string BotDisabled(string tenantName, string menuUrl, string? contactPhone, string locale)
    {
        if (locale == "en")
        {
            var contact = !string.IsNullOrWhiteSpace(contactPhone) ? $" at {contactPhone}" : "";
            return $"Dear customer, automated WhatsApp support for '{tenantName}' is temporarily unavailable. You can place your orders on our official web store: {menuUrl} or contact us directly{contact}.";
        }

        var esContact = !string.IsNullOrWhiteSpace(contactPhone) ? $" al {contactPhone}" : "";
        return $"Estimado/a cliente, la atención automatizada por WhatsApp para '{tenantName}' no se encuentra disponible temporalmente. Puedes realizar tus pedidos en nuestra tienda web oficial: {menuUrl} o comunicarte directamente{esContact}.";
    }

    public static string ConsentRevoked(string tenantName, string locale) => locale == "en"
        ? $"Your consent for personal data processing with '{tenantName}' has been revoked. Your data will not be processed. If you wish to browse the menu or place orders via WhatsApp in the future, please reply 'ACCEPT'."
        : $"Tu consentimiento para el tratamiento de datos personales en '{tenantName}' ha sido revocado conforme a la LOPDP. Tus datos no serán procesados. Si en el futuro deseas consultar el menú o realizar pedidos por WhatsApp, deberás autorizarnos nuevamente respondiendo 'ACEPTO'.";

    public static string ConsentAccepted(string tenantName, string locale) => locale == "en"
        ? $"Thank you. Your consent for personal data processing with '{tenantName}' has been recorded.\n\nHow can we help you today? You can ask about our menu, combos, branch hours, or check your order status."
        : $"Muchas gracias. Tu consentimiento para el tratamiento de datos personales en '{tenantName}' ha quedado registrado conforme a la Ley Orgánica de Protección de Datos Personales (LOPDP).\n\n¿En qué podemos ayudarte hoy? Puedes consultar nuestro menú oficial, combos, horarios de atención de nuestras sucursales o el estado de tus pedidos.";

    public static string ConsentPrompt(string tenantName, string policyUrl, string locale) => locale == "en"
        ? $"Welcome to '{tenantName}'. To comply with personal data protection regulations, we need your authorization to process your phone number and assist you with your orders and inquiries securely.\n\nYou can review our official privacy policy at:\n{policyUrl}\n\nTo continue, please reply with the word *ACCEPT*."
        : $"Bienvenido a '{tenantName}'. En cumplimiento de la Ley Orgánica de Protección de Datos Personales (LOPDP), requerimos tu autorización para tratar tu número telefónico y atender tus pedidos y consultas de forma segura.\n\nPuedes revisar nuestra política de privacidad oficial en:\n{policyUrl}\n\nPara continuar y acceder a nuestra atención, por favor responde con la palabra *ACEPTO*.";

    public static string AccountMagicLink(string tenantName, string directAccountUrl, string locale) => locale == "en"
        ? $"Here is your secure direct sign-in link for '{tenantName}' (valid for 15 minutes, single use):\n{directAccountUrl}\n\nOpening it will sign you in automatically without a password."
        : $"Aquí tienes tu enlace seguro de acceso directo a '{tenantName}' (válido por 15 minutos, un solo uso):\n{directAccountUrl}\n\nAl abrirlo ingresarás automáticamente a tu cuenta sin contraseñas.";

    public static string TemporaryError(string locale) => locale == "en"
        ? "Dear customer, a temporary issue occurred while processing your message. Please visit our online store or try again in a moment."
        : "Estimado/a cliente, ocurrió un inconveniente temporal procesando tu mensaje. Si deseas ordenar, visita nuestra tienda en línea o intenta nuevamente en unos instantes.";

    public static string InboundLoginExpired(string locale) => locale == "en"
        ? "This access code has expired or has already been used. Please request a new code from the sign-in screen."
        : "El código de acceso expiró o ya fue utilizado. Por favor genera un nuevo acceso desde la pantalla de inicio de sesión.";

    public static string InboundLoginConfirmed(string? contactName, string magicUrl, string locale)
    {
        var greeting = FormatContactName(contactName);
        return locale == "en"
            ? $"Done{greeting}, your identity has been verified.\n\nReturn to your browser tab (it will sign in automatically) or open directly here:\n{magicUrl}"
            : $"Listo{greeting}, tu identidad fue verificada.\n\nVuelve a la pestaña del navegador (iniciará sesión automáticamente) o ingresa directo aquí:\n{magicUrl}";
    }

    public static string ClosedOrderLocationSaved(
        string? contactName,
        int orderNumber,
        OrderStatus status,
        string tenantName,
        string menuUrl,
        string locale)
    {
        var greeting = FormatContactName(contactName);
        if (locale == "en")
        {
            var statusLabel = status == OrderStatus.Delivered ? "delivered" : "cancelled";
            return $"Hello{greeting}. Your Order #{orderNumber} is already {statusLabel}. " +
                $"We have saved your location for your next delivery order with '{tenantName}'.\n\n" +
                $"If you would like to place a new order, visit our official menu:\n{menuUrl}";
        }

        var esStatusLabel = status == OrderStatus.Delivered ? "entregado" : "cancelado";
        return $"Hola{greeting}. Tu Pedido #{orderNumber} ya se encuentra {esStatusLabel}. " +
            $"Hemos guardado tu ubicación para tu siguiente pedido a domicilio en '{tenantName}'.\n\n" +
            $"Si deseas realizar una nueva orden, visita nuestro menú oficial:\n{menuUrl}";
    }

    public static string OutOfCoverage(
        string? contactName,
        double latitude,
        double longitude,
        int orderNumber,
        string tenantName,
        string nearestBranchName,
        double nearestDistanceKm,
        string? contactPhone,
        string locale)
    {
        var greeting = FormatContactName(contactName);
        if (locale == "en")
        {
            var contact = !string.IsNullOrWhiteSpace(contactPhone) ? $" at {contactPhone}" : "";
            return string.Format(
                CultureInfo.InvariantCulture,
                "Hello{0}. We received your location ({1:F5}, {2:F5}) for Order #{3}, however it is outside our delivery coverage area for '{4}'.\n\n" +
                "Our nearest branch is {5} ({6:F1} km away). Please contact us directly{7} to coordinate delivery or pickup.",
                greeting, latitude, longitude, orderNumber, tenantName, nearestBranchName, nearestDistanceKm, contact);
        }

        var esContact = !string.IsNullOrWhiteSpace(contactPhone) ? $" al {contactPhone}" : "";
        return string.Format(
            CultureInfo.InvariantCulture,
            "Hola{0}. Hemos recibido tu ubicación ({1:F5}, {2:F5}) para el Pedido #{3}, sin embargo se encuentra fuera de nuestra zona de cobertura de despacho para '{4}'.\n\n" +
            "Nuestra sucursal más cercana es {5} a {6:F1} km. Por favor comunícate directamente{7} para coordinar la entrega o retiro en local.",
            greeting, latitude, longitude, orderNumber, tenantName, nearestBranchName, nearestDistanceKm, esContact);
    }

    public static string OrderLocationUpdated(
        int orderNumber,
        OrderStatus status,
        string branchName,
        double distanceKm,
        double latitude,
        double longitude,
        string? addressStreet,
        bool isLiveLocation,
        string trackingUrl,
        string locale)
    {
        var sb = new StringBuilder();
        if (locale == "en")
        {
            var typeDesc = isLiveLocation ? "real-time (Live Location)" : "pinned";
            sb.AppendFormat(CultureInfo.InvariantCulture, "Your {0} location has been registered for Order #{1}.\n\n", typeDesc, orderNumber);
            sb.AppendFormat(CultureInfo.InvariantCulture, "- Order status: {0}\n", GetOrderStatusName(status, "en"));
            sb.AppendFormat(CultureInfo.InvariantCulture, "- Assigned branch: {0} ({1:F1} km)\n", branchName, distanceKm);
            sb.AppendFormat(CultureInfo.InvariantCulture, "- Coordinates: {0:F5}, {1:F5}\n", latitude, longitude);

            if (!string.IsNullOrWhiteSpace(addressStreet))
            {
                sb.AppendFormat(CultureInfo.InvariantCulture, "- Address: {0}\n", addressStreet);
            }

            if (isLiveLocation)
            {
                sb.AppendLine("- Telemetry: Your driver will receive live position updates during delivery.");
            }

            sb.AppendFormat(CultureInfo.InvariantCulture, "\nTrack your order and live map here:\n{0}", trackingUrl);
            return sb.ToString();
        }

        var esTypeDesc = isLiveLocation ? "en tiempo real (Live Location)" : "actual fija";
        sb.AppendFormat(CultureInfo.InvariantCulture, "Ubicación {0} registrada exitosamente para tu Pedido #{1}.\n\n", esTypeDesc, orderNumber);
        sb.AppendFormat(CultureInfo.InvariantCulture, "- Estado del pedido: {0}\n", GetOrderStatusName(status, "es"));
        sb.AppendFormat(CultureInfo.InvariantCulture, "- Sucursal asignada: {0} ({1:F1} km)\n", branchName, distanceKm);
        sb.AppendFormat(CultureInfo.InvariantCulture, "- Coordenadas satelitales: {0:F5}, {1:F5}\n", latitude, longitude);

        if (!string.IsNullOrWhiteSpace(addressStreet))
        {
            sb.AppendFormat(CultureInfo.InvariantCulture, "- Dirección: {0}\n", addressStreet);
        }

        if (isLiveLocation)
        {
            sb.AppendLine("- Telemetría: El repartidor recibirá tu posición en tiempo real durante el despacho.");
        }

        sb.AppendFormat(CultureInfo.InvariantCulture, "\nPuedes visualizar el avance de tu orden y el mapa en vivo aquí:\n{0}", trackingUrl);
        return sb.ToString();
    }

    public static string DefaultLocationSavedNoOrder(
        string? contactName,
        double latitude,
        double longitude,
        string tenantName,
        string menuUrl,
        string locale)
    {
        var greeting = FormatContactName(contactName);
        if (locale == "en")
        {
            return string.Format(
                CultureInfo.InvariantCulture,
                "Hello{0}. We received your location ({1:F5}, {2:F5}) and saved it for your upcoming delivery orders with '{3}'.\n\n" +
                "You do not currently have an active order in progress. To browse our official menu or place an order, visit:\n{4}",
                greeting, latitude, longitude, tenantName, menuUrl);
        }

        return string.Format(
            CultureInfo.InvariantCulture,
            "Hola{0}. Hemos recibido tu ubicación ({1:F5}, {2:F5}) y ha quedado guardada en nuestro sistema para tus próximos pedidos a domicilio en '{3}'.\n\n" +
            "Actualmente no tienes un pedido activo en curso. Para consultar nuestro menú oficial o realizar un pedido, ingresa a:\n{4}",
            greeting, latitude, longitude, tenantName, menuUrl);
    }

    public static string GetOrderStatusName(OrderStatus status, string locale)
    {
        if (locale == "en")
        {
            return status switch
            {
                OrderStatus.Created => "Received, awaiting confirmation",
                OrderStatus.PendingValidation => "Pending payment verification",
                OrderStatus.Confirmed => "Confirmed by the restaurant",
                OrderStatus.InKitchen => "Being prepared in the kitchen",
                OrderStatus.ReadyForDelivery => "Ready and packed for dispatch",
                OrderStatus.OnTheWay => "On the way with your driver",
                OrderStatus.Delivered => "Delivered",
                OrderStatus.Cancelled => "Cancelled",
                _ => status.ToString()
            };
        }

        return status switch
        {
            OrderStatus.Created => "Recibido en espera de confirmación",
            OrderStatus.PendingValidation => "Pendiente de validación de pago",
            OrderStatus.Confirmed => "Confirmado por el restaurante",
            OrderStatus.InKitchen => "En preparación en cocina",
            OrderStatus.ReadyForDelivery => "Listo y empacado para despacho",
            OrderStatus.OnTheWay => "En camino con el repartidor hacia tu dirección",
            OrderStatus.Delivered => "Entregado exitosamente",
            OrderStatus.Cancelled => "Cancelado",
            _ => status.ToString()
        };
    }

    private static string FormatContactName(string? contactName) =>
        !string.IsNullOrWhiteSpace(contactName) ? $" {contactName.Trim()}" : "";

    [GeneratedRegex(@"\b(?:hello|hi|hey|good\s+(?:morning|afternoon|evening)|please|thanks?|thank\s+you|accept|i\s+accept|agree|yes|revoke|delete\s+my\s+data|opt\s+out|my\s+account|sign\s+in|log\s*in|access\s+link|order|where\s+is|status|tracking|delivery|driver|price|how\s+much|code)\b", RegexOptions.IgnoreCase)]
    private static partial Regex EnglishSignalRegex();

    [GeneratedRegex(@"\b(?:hola|buenos\s+d[ií]as|buenas\s+(?:tardes|noches)|gracias|por\s+favor|acepto|aceptar|s[ií]|autorizo|revocar|eliminar|mi\s+cuenta|iniciar\s+sesi[oó]n|pedido|orden|d[oó]nde|estado|cu[aá]nto|repartidor|c[oó]digo)\b", RegexOptions.IgnoreCase)]
    private static partial Regex SpanishSignalRegex();
}
