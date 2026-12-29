"use client";

import { AuthGuard, UserRole } from "@/features/auth";
import { CashierTablesView } from "@/features/dine-in/components/CashierTablesView";

export default function CajaPage() {
  return (
    <AuthGuard
      allowedRoles={[
        UserRole.SuperAdmin,
        UserRole.TenantAdmin,
        UserRole.BranchManager,
        UserRole.Cashier,
      ]}
    >
      <CashierTablesView />
    </AuthGuard>
  );
}
