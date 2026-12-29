using Delivery.Core.Domain.Enums;

namespace Delivery.Core.Domain.Entities;

public class OrderItem
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    /// <summary>
    /// Snapshot inmutable del nombre del producto al momento exacto de la venta.
    /// </summary>
    public string ProductNameSnapshot { get; set; } = string.Empty;

    /// <summary>
    /// Snapshot inmutable del precio unitario base al momento exacto de la venta.
    /// </summary>
    public decimal UnitPriceSnapshot { get; set; }

    /// <summary>
    /// Snapshot del porcentaje de IVA aplicable al momento de la venta.
    /// </summary>
    public decimal TaxRateSnapshot { get; set; }

    public int Quantity { get; set; }

    /// <summary>
    /// Número secuencial de ronda enviada a cocina en servicio de mesa (1, 2, 3...).
    /// </summary>
    public int RoundNumber { get; set; } = 1;

    /// <summary>
    /// Etiqueta opcional del puesto o comensal (ej. "Puesto 1", "Ana") para facilitar servicio y división de cuenta.
    /// </summary>
    public string? GuestLabel { get; set; }

    /// <summary>
    /// Estado de preparación de este ítem en cocina/mostrador.
    /// </summary>
    public OrderStatus KitchenStatus { get; set; } = OrderStatus.Confirmed;

    /// <summary>
    /// Marca temporal de envío a cocina/mostrador.
    /// </summary>
    public DateTime? SentToKitchenAt { get; set; }

    /// <summary>
    /// Cantidad ya liquidada en pagos parciales o división de cuenta en caja.
    /// </summary>
    public int PaidQuantity { get; set; }

    /// <summary>
    /// Instrucciones específicas de preparación en cocina (ej. "Pechuga bien cocida, sin ensalada").
    /// </summary>
    public string? Notes { get; set; }

    // Navegación
    public ICollection<OrderItemModifier> Modifiers { get; set; } = new List<OrderItemModifier>();
}
