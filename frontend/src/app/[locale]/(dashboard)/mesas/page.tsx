"use client";

import { useState } from "react";
import { AuthGuard, UserRole } from "@/features/auth";
import { SalonTablesView } from "@/features/dine-in/components/SalonTablesView";
import { TablePreBillModal } from "@/features/dine-in/components/TablePreBillModal";

export default function MesasPage() {
  const [preBillOrderId, setPreBillOrderId] = useState<string | null>(null);

  return (
    <AuthGuard
      allowedRoles={[
        UserRole.SuperAdmin,
        UserRole.TenantAdmin,
        UserRole.BranchManager,
        UserRole.Cashier,
        UserRole.Waiter,
      ]}
    >
      <SalonTablesView onOpenPreBill={setPreBillOrderId} />
      <TablePreBillModal orderId={preBillOrderId} onClose={() => setPreBillOrderId(null)} />
    </AuthGuard>
  );
}
