import type {
  TenantBranchSummaryDto,
  TenantStorefrontConfigDto,
} from "@/shared/types/tenant-api";

export interface WhatsAppOrderItemInput {
  name: string;
  quantity: number;
  unitPrice: number;
  modifiers?: { name: string; additionalPrice: number }[];
}

export function normalizeWhatsAppDigits(phone?: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) {
    digits = "593" + digits.slice(1);
  } else if (!digits.startsWith("593") && digits.length === 9) {
    digits = "593" + digits;
  }
  return digits;
}

export function resolveActiveBranch(
  tenant?: Pick<TenantStorefrontConfigDto, "branches"> | null,
  selectedBranchId?: number | null
): TenantBranchSummaryDto | null {
  const branches = tenant?.branches?.filter((b) => b.isActive !== false) ?? [];
  if (branches.length === 0) return null;
  if (selectedBranchId != null) {
    const matched = branches.find((b) => b.id === selectedBranchId);
    if (matched) return matched;
  }
  return branches[0];
}

export function resolveWhatsAppPhone(
  branch?: Pick<TenantBranchSummaryDto, "whatsAppPhone" | "phone"> | null,
  tenant?: Pick<TenantStorefrontConfigDto, "contactPhone" | "branches"> | null
): string | null {
  return (
    branch?.whatsAppPhone?.trim() ||
    branch?.phone?.trim() ||
    tenant?.contactPhone?.trim() ||
    tenant?.branches?.[0]?.whatsAppPhone?.trim() ||
    tenant?.branches?.[0]?.phone?.trim() ||
    null
  );
}

export function buildDirectWhatsAppUrl(params: {
  phone?: string | null;
  tenantName?: string | null;
  branchName?: string | null;
  customMessage?: string | null;
}): string | null {
  const digits = normalizeWhatsAppDigits(params.phone);
  if (!digits) return null;

  const cleanBrand = params.tenantName?.trim() || "Restaurante";
  const branchSuffix = params.branchName?.trim()
    ? ` (Sucursal ${params.branchName.trim()})`
    : "";

  const message =
    params.customMessage?.trim() ||
    `Hola ${cleanBrand}${branchSuffix}, vengo desde su pagina web y deseo realizar una consulta.`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildProductInquiryWhatsAppUrl(params: {
  phone?: string | null;
  tenantName?: string | null;
  branchName?: string | null;
  productName: string;
  productPrice?: number;
}): string | null {
  const cleanBrand = params.tenantName?.trim() || "Restaurante";
  const branchSuffix = params.branchName?.trim()
    ? ` (Sucursal ${params.branchName.trim()})`
    : "";
  const priceSuffix =
    typeof params.productPrice === "number"
      ? ` ($${params.productPrice.toFixed(2)})`
      : "";

  return buildDirectWhatsAppUrl({
    phone: params.phone,
    tenantName: cleanBrand,
    branchName: params.branchName,
    customMessage: `Hola ${cleanBrand}${branchSuffix}, deseo consultar sobre "${params.productName}"${priceSuffix}.`,
  });
}

export function buildWhatsAppOrderUrl(params: {
  phone?: string | null;
  tenantName?: string | null;
  branchName?: string | null;
  items: WhatsAppOrderItemInput[];
  subtotal: number;
  currencyCode?: string;
}): string | null {
  const digits = normalizeWhatsAppDigits(params.phone);
  if (!digits || params.items.length === 0) return null;

  const cleanBrand = params.tenantName?.trim() || "Restaurante";
  const currency = params.currencyCode?.trim() || "USD";
  const lines: string[] = [`Hola ${cleanBrand}, deseo realizar el siguiente pedido:`];

  if (params.branchName?.trim()) {
    lines.push(`Sucursal: ${params.branchName.trim()}`);
  }

  lines.push("");

  for (const item of params.items) {
    const modifiersExtra = (item.modifiers ?? []).reduce(
      (acc, mod) => acc + mod.additionalPrice,
      0
    );
    const lineTotal = (item.unitPrice + modifiersExtra) * item.quantity;
    lines.push(`- ${item.quantity}x ${item.name} ($${lineTotal.toFixed(2)})`);
    if (item.modifiers && item.modifiers.length > 0) {
      const modNames = item.modifiers.map((m) => m.name).join(", ");
      lines.push(`  Opciones: ${modNames}`);
    }
  }

  lines.push("");
  lines.push(`Total estimado: $${params.subtotal.toFixed(2)} ${currency}`);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}
