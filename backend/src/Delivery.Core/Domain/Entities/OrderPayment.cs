using Delivery.Core.Domain.Common;
using Delivery.Core.Domain.Enums;

namespace Delivery.Core.Domain.Entities;

/// <summary>
/// Registro contable de pago (total, mixto o parcial por división de cuenta) asociado a una orden.
/// </summary>
public class OrderPayment : IMustHaveTenant
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid TenantId { get; set; }
    public Tenant Tenant { get; set; } = null!;

    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public Guid? ShiftId { get; set; }
    public CashShift? Shift { get; set; }

    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.CashOnDelivery;

    /// <summary>
    /// Monto neto aplicado al saldo de la orden (USD).
    /// </summary>
    public decimal Amount { get; set; }

    /// <summary>
    /// Efectivo físico entregado por el cliente (solo cuando PaymentMethod es CashOnDelivery).
    /// </summary>
    public decimal? CashReceived { get; set; }

    /// <summary>
    /// Vuelto calculado entregado al cliente (USD).
    /// </summary>
    public decimal? ChangeDue { get; set; }

    /// <summary>
    /// Identificador opcional del pagador en cuenta dividida (ej. "Puesto 1", "Cliente A").
    /// </summary>
    public string? PayerLabel { get; set; }

    /// <summary>
    /// Resumen legible de ítems liquidados en este pago parcial.
    /// </summary>
    public string? PaidItemsSummary { get; set; }

    public Guid? ProcessedByUserId { get; set; }
    public User? ProcessedByUser { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
