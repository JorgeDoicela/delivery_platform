using Delivery.Core.Domain.Common;

namespace Delivery.Core.Domain.Entities;

public class DiningTable : IMustHaveTenant
{
    public int Id { get; set; }
    public Guid TenantId { get; set; }
    public Tenant Tenant { get; set; } = null!;

    public int BranchId { get; set; }
    public Branch Branch { get; set; } = null!;

    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Zona física del establecimiento (ej. "Salón Principal", "Terraza", "VIP", "Barra").
    /// </summary>
    public string Zone { get; set; } = "Salón Principal";

    /// <summary>
    /// Capacidad estimada de comensales en la mesa.
    /// </summary>
    public int Capacity { get; set; } = 4;

    /// <summary>
    /// Orden de presentación en la cuadrícula de mesas del mesero.
    /// </summary>
    public int DisplayOrder { get; set; }

    public bool IsActive { get; set; } = true;
}

