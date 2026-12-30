namespace Delivery.Core.Domain.Enums;

/// <summary>
/// Modo comercial de operación de la vitrina pública del comercio.
/// Controlado exclusivamente por SuperAdmin para habilitar planes escalonados.
/// </summary>
public enum StorefrontMode
{
    /// <summary>
    /// Flujo completo de comercio electrónico: catálogo, bolsa, checkout web, cuentas de clientes,
    /// pagos, cocina KDS, reparto y rastreo en tiempo real.
    /// </summary>
    FullEcommerce = 0,

    /// <summary>
    /// Catálogo interactivo con bolsa local que despacha el pedido formateado hacia WhatsApp
    /// de la sucursal seleccionada. Sin login de comensales, checkout web ni órdenes en base de datos.
    /// </summary>
    WhatsAppCatalog = 1,

    /// <summary>
    /// Landing informativa, directorio/mapa de sucursales y carta digital solo lectura
    /// con redirección directa a WhatsApp. Sin bolsa, checkout, rastreo ni cuentas de clientes.
    /// </summary>
    LandingOnly = 2
}
