"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Building2, Receipt, Wallet, Users, Clock, Loader2, CheckCircle2 } from "lucide-react";
import type { DiningTableLiveDto } from "@/shared/types/api";
import { Select, type SelectOption } from "@/shared/components/Select";
import { useBranchesQuery, useCurrentTenantQuery } from "@/features/tenant";
import { useAuthStore, UserRole } from "@/features/auth";
import { formatCurrency } from "@/shared/lib/utils";
import { useBranchTables } from "../hooks/useBranchTables";
import { TableSettlementModal } from "./TableSettlementModal";
import { TablePreBillModal } from "./TablePreBillModal";

export function CashierTablesView() {
  const t = useTranslations("dinein.cashier");
  const tSalon = useTranslations("dinein.salon");
  const { data: tenant } = useCurrentTenantQuery();
  const { data: branchesData } = useBranchesQuery();
  const user = useAuthStore((s) => s.user);

  const branches = useMemo(
    () => branchesData ?? tenant?.branches ?? [],
    [branchesData, tenant?.branches]
  );

  const parsedUserBranchId =
    user?.branchId !== null && user?.branchId !== undefined
      ? Number(user.branchId)
      : null;
  const userBranchId =
    parsedUserBranchId !== null && !Number.isNaN(parsedUserBranchId)
      ? parsedUserBranchId
      : null;

  const isBranchScoped =
    (user?.role === "Cashier" ||
      user?.role === UserRole.Cashier ||
      Number(user?.role) === 4) &&
    Boolean(userBranchId);

  const [selectedBranchId, setSelectedBranchId] = useState<number>(userBranchId ?? 1);
  const branchId =
    isBranchScoped && userBranchId
      ? userBranchId
      : branches.length > 0 && !branches.some((b) => b.id === selectedBranchId)
        ? (userBranchId && branches.some((b) => b.id === userBranchId)
            ? userBranchId
            : branches[0].id)
        : selectedBranchId;

  const branchOptions = useMemo<SelectOption<number>[]>(
    () => branches.map((b) => ({ value: b.id, label: b.name })),
    [branches]
  );

  const { data, isLoading, isError, refetch } = useBranchTables(branchId);
  const [settlingOrderId, setSettlingOrderId] = useState<string | null>(null);
  const [preBillOrderId, setPreBillOrderId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const billingTables = useMemo(
    () => (data?.tables ?? []).filter((tb) => tb.tableStatus === "BillingRequested"),
    [data?.tables]
  );

  const occupiedTables = useMemo(
    () => (data?.tables ?? []).filter((tb) => tb.tableStatus === "Occupied"),
    [data?.tables]
  );

  const renderElapsed = (openedAt?: string | null) => {
    if (!openedAt) return null;
    const mins = Math.max(0, Math.floor((nowMs - new Date(openedAt).getTime()) / 60000));
    return `${mins} min`;
  };

  const renderTableCard = (table: DiningTableLiveDto, isPriority: boolean) => (
    <div
      key={table.id}
      className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 transition-all ${
        isPriority
          ? "bg-brand-accent/10 border-brand-accent/70 shadow-md"
          : "bg-surface-card border-surface-border"
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {table.zone}
            </span>
            <h3 className="font-display font-black text-2xl uppercase tracking-tight text-text-strong">
              {table.name}
            </h3>
          </div>
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-surface-canvas border border-surface-border text-text-strong">
            #{table.activeOrderNumber}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {tSalon("guestsLabel", { count: table.guestCount ?? 1 })}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {renderElapsed(table.openedAt)}
          </span>
          <span>{tSalon("itemsLabel", { count: table.activeItemsCount })}</span>
        </div>

        <div className="pt-2 border-t border-surface-border/70 flex items-baseline justify-between">
          <div>
            <span className="text-[11px] uppercase font-bold text-text-muted block">
              {tSalon("balanceDueLabel")}
            </span>
            <span className="font-mono font-black text-2xl text-brand-primary tabular-nums">
              {formatCurrency(table.balanceDue)}
            </span>
          </div>
          {table.paidAmount > 0 && (
            <span className="text-xs font-mono font-bold text-status-success">
              -{formatCurrency(table.paidAmount)}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => table.activeOrderId && setPreBillOrderId(table.activeOrderId)}
          className="min-h-[44px] px-4 rounded-full bg-surface-canvas border border-surface-border text-xs font-bold uppercase tracking-wider text-text-strong hover:bg-surface-card-hover inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Receipt className="w-4 h-4 text-brand-primary" />
          <span>{t("preBillCta")}</span>
        </button>
        <button
          type="button"
          onClick={() => table.activeOrderId && setSettlingOrderId(table.activeOrderId)}
          className="flex-1 min-h-[44px] px-4 rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-black uppercase tracking-wider font-display inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-95"
        >
          <Wallet className="w-4 h-4" />
          <span>{t("collectCta")}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-3xl uppercase tracking-tight text-text-strong">
            {t("title")}
          </h1>
          <p className="text-sm text-text-muted mt-0.5">{t("subtitle")}</p>
        </div>
        {!isBranchScoped && branchOptions.length > 1 && (
          <div className="w-full sm:w-64">
            <Select
              value={branchId}
              onChange={(val) => setSelectedBranchId(Number(val))}
              options={branchOptions}
              leftIcon={Building2}
            />
          </div>
        )}
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-status-success/15 border border-status-success/40 text-status-success text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-brand-primary" />
        </div>
      ) : isError ? (
        <div className="p-6 rounded-3xl bg-status-danger/10 border border-status-danger/30 text-center space-y-3">
          <p className="text-sm font-semibold text-status-danger">Error loading cashier tables.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-5 py-2 rounded-full bg-brand-primary text-white text-xs font-bold uppercase cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : data && !data.effectiveEnableDineIn ? (
        <div className="p-10 rounded-3xl bg-surface-card border border-surface-border text-center max-w-lg mx-auto space-y-2">
          <h2 className="font-display font-black text-xl uppercase text-text-strong">
            {tSalon("disabledTitle")}
          </h2>
          <p className="text-sm text-text-muted">{tSalon("disabledDescription")}</p>
        </div>
      ) : billingTables.length === 0 && occupiedTables.length === 0 ? (
        <div className="p-10 rounded-3xl bg-surface-card border border-surface-border text-center max-w-lg mx-auto space-y-2">
          <h2 className="font-display font-black text-xl uppercase text-text-strong">
            {t("emptyTitle")}
          </h2>
          <p className="text-sm text-text-muted">{t("emptyDescription")}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {billingTables.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display font-black text-base uppercase tracking-wider text-brand-primary">
                {t("billingPriorityHeading", { count: billingTables.length })}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {billingTables.map((tb) => renderTableCard(tb, true))}
              </div>
            </section>
          )}

          {occupiedTables.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display font-black text-base uppercase tracking-wider text-text-muted">
                {t("openTablesHeading", { count: occupiedTables.length })}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {occupiedTables.map((tb) => renderTableCard(tb, false))}
              </div>
            </section>
          )}
        </div>
      )}

      <TableSettlementModal
        orderId={settlingOrderId}
        onClose={() => setSettlingOrderId(null)}
        onSettled={(msg) => setNotice(msg)}
      />
      <TablePreBillModal
        orderId={preBillOrderId}
        onClose={() => setPreBillOrderId(null)}
      />
    </div>
  );
}
