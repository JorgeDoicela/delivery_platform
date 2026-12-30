"use client";

import React, { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Building2, Users, Clock, UtensilsCrossed, Receipt, Loader2 } from "lucide-react";
import type { DiningTableLiveDto } from "@/shared/types/api";
import { Select, type SelectOption } from "@/shared/components/Select";
import { useBranchesQuery, useCurrentTenantQuery } from "@/features/tenant";
import { useAuthStore, UserRole } from "@/features/auth";
import { formatCurrency } from "@/shared/lib/utils";
import { useBranchTables } from "../hooks/useBranchTables";
import { dineInApi } from "../api/dineInApi";
import { OpenTableModal } from "./OpenTableModal";
import { TableOrderComposer } from "./TableOrderComposer";

interface SalonTablesViewProps {
  onOpenPreBill?: (orderId: string) => void;
}

export function SalonTablesView({ onOpenPreBill }: SalonTablesViewProps) {
  const t = useTranslations("dinein.salon");
  const queryClient = useQueryClient();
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
    (user?.role === "Waiter" ||
      user?.role === UserRole.Waiter ||
      user?.role === "Cashier" ||
      user?.role === UserRole.Cashier ||
      Number(user?.role) === 8 ||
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

  const { data, isLoading } = useBranchTables(branchId);
  const [selectedZone, setSelectedZone] = useState<string>("__ALL__");
  const [tableToOpen, setTableToOpen] = useState<DiningTableLiveDto | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tables = useMemo(() => data?.tables ?? [], [data?.tables]);
  const zones = useMemo(
    () => Array.from(new Set(tables.map((tb) => tb.zone))),
    [tables]
  );

  const filteredTables = useMemo(
    () =>
      selectedZone === "__ALL__"
        ? tables
        : tables.filter((tb) => tb.zone === selectedZone),
    [tables, selectedZone]
  );

  const availableTables = useMemo(
    () => tables.filter((tb) => tb.tableStatus === "Available"),
    [tables]
  );

  const handleOpenTable = async (guestCount: number, customerName?: string) => {
    if (!tableToOpen) return;
    setIsOpening(true);
    setErrorMsg(null);
    try {
      const res = await dineInApi.openTable(tableToOpen.id, { guestCount, customerName });
      await queryClient.invalidateQueries({ queryKey: ["branch-tables", branchId] });
      setTableToOpen(null);
      setActiveOrderId(res.orderId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setIsOpening(false);
    }
  };

  if (activeOrderId) {
    return (
      <TableOrderComposer
        orderId={activeOrderId}
        availableTables={availableTables}
        onBack={() => setActiveOrderId(null)}
        onOpenPreBill={onOpenPreBill}
      />
    );
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-surface-border">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-primary flex items-center justify-center text-white">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-normal font-display text-text-strong">
              {t("title")}
              {tenant?.name ? (
                <>
                  <span className="text-text-muted mx-2 font-normal">•</span>
                  <span className="text-brand-primary">{tenant.name}</span>
                </>
              ) : null}
            </h1>
          </div>
        </div>

        {branches.length > 1 && !isBranchScoped && (
          <Select<number>
            options={branchOptions}
            value={branchId}
            onChange={(val) => setSelectedBranchId(Number(val))}
            size="sm"
            leftIcon={Building2}
            variant="surface"
            className="w-auto min-w-[180px]"
            triggerClassName="!rounded-full !py-2 !px-4 font-bold uppercase tracking-wider text-sm"
          />
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-status-danger/15 border border-status-danger/40 text-status-danger text-sm font-semibold">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-brand-primary" />
        </div>
      ) : data && !data.effectiveEnableDineIn ? (
        <div className="max-w-lg mx-auto my-12 p-6 bg-surface-card border border-surface-border rounded-3xl text-center space-y-2">
          <UtensilsCrossed className="w-10 h-10 text-text-muted mx-auto" />
          <h2 className="font-display font-bold text-xl uppercase text-text-strong">
            {t("disabledTitle")}
          </h2>
          <p className="text-sm text-text-muted">{t("disabledDescription")}</p>
        </div>
      ) : (
        <>
          {zones.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedZone("__ALL__")}
                className={`px-4 py-2 min-h-[40px] rounded-full text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer ${
                  selectedZone === "__ALL__"
                    ? "bg-brand-primary text-white"
                    : "bg-surface-card border border-surface-border text-text-muted"
                }`}
              >
                {t("allZones")}
              </button>
              {zones.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setSelectedZone(z)}
                  className={`px-4 py-2 min-h-[40px] rounded-full text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer ${
                    selectedZone === z
                      ? "bg-brand-primary text-white"
                      : "bg-surface-card border border-surface-border text-text-muted"
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {filteredTables.map((table) => {
              const isAvailable = table.tableStatus === "Available";
              const isBilling = table.tableStatus === "BillingRequested";

              const cardBorder = isBilling
                ? "border-brand-accent ring-1 ring-brand-accent/40"
                : !isAvailable
                  ? "border-brand-primary/50"
                  : "border-surface-border hover:border-brand-primary/40";

              const statusBadge = isBilling
                ? "bg-brand-accent/20 text-brand-accent"
                : !isAvailable
                  ? "bg-brand-primary/15 text-brand-primary"
                  : "bg-status-success/15 text-status-success";

              const statusText = isBilling
                ? t("statusBilling")
                : !isAvailable
                  ? t("statusOccupied")
                  : t("statusAvailable");

              const openedTime = table.openedAt
                ? new Date(table.openedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : null;

              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => {
                    if (isAvailable) {
                      setTableToOpen(table);
                    } else if (table.activeOrderId) {
                      setActiveOrderId(table.activeOrderId);
                    }
                  }}
                  className={`text-left bg-surface-card border ${cardBorder} rounded-3xl p-4 flex flex-col justify-between gap-3 min-h-[146px] transition-all active:scale-95 cursor-pointer shadow-xs`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block truncate">
                        {table.zone}
                      </span>
                      <h3 className="font-display font-bold text-xl uppercase tracking-normal text-text-strong truncate">
                        {table.name}
                      </h3>
                    </div>
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shrink-0 ${statusBadge}`}
                    >
                      {statusText}
                    </span>
                  </div>

                  {isAvailable ? (
                    <div className="flex items-center gap-1.5 text-xs text-text-muted font-mono">
                      <Users className="w-3.5 h-3.5" />
                      <span>{t("guestsLabel", { count: table.capacity })}</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-text-muted">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {openedTime}
                        </span>
                        {table.latestRoundNumber > 0 && (
                          <span className="font-bold text-text-strong">
                            {t("roundBadge", { round: table.latestRoundNumber })}
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline justify-between pt-1 border-t border-surface-border">
                        <span className="text-xs text-text-muted">
                          {t("itemsLabel", { count: table.activeItemsCount })}
                        </span>
                        <span className="font-mono font-bold text-base text-brand-primary tabular-nums flex items-center gap-1">
                          {isBilling && <Receipt className="w-3.5 h-3.5 text-brand-accent" />}
                          {formatCurrency(table.balanceDue)}
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      <OpenTableModal
        table={tableToOpen}
        isSubmitting={isOpening}
        onConfirm={handleOpenTable}
        onClose={() => setTableToOpen(null)}
      />
    </div>
  );
}
