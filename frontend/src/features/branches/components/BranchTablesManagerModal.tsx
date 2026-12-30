"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { X, Plus, Pencil, Trash2, Users, Loader2, AlertCircle, UtensilsCrossed } from "lucide-react";
import type { BranchDetailDto, DiningTableLiveDto } from "@/shared/types/api";
import { dineInApi } from "@/features/dine-in/api/dineInApi";

interface BranchTablesManagerModalProps {
  branch: BranchDetailDto | null;
  isOpen: boolean;
  onClose: () => void;
}

export function BranchTablesManagerModal({
  branch,
  isOpen,
  onClose,
}: BranchTablesManagerModalProps) {
  const t = useTranslations("dinein.manager");
  const queryClient = useQueryClient();

  const [editingTable, setEditingTable] = useState<DiningTableLiveDto | null>(null);
  const [name, setName] = useState("");
  const [zone, setZone] = useState("Salón Principal");
  const [capacity, setCapacity] = useState(4);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["branch-tables-admin", branch?.id],
    queryFn: () => dineInApi.getBranchTables(branch!.id, true),
    enabled: Boolean(isOpen && branch?.id),
  });

  if (!isOpen || !branch) return null;

  const tables = data?.tables ?? [];

  const resetForm = () => {
    setEditingTable(null);
    setName("");
    setZone("Salón Principal");
    setCapacity(4);
    setDisplayOrder(0);
    setIsActive(true);
    setErrorMsg(null);
  };

  const startEdit = (table: DiningTableLiveDto) => {
    setEditingTable(table);
    setName(table.name);
    setZone(table.zone);
    setCapacity(table.capacity);
    setDisplayOrder(table.displayOrder);
    setIsActive(table.isActive);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const payload = {
        name: name.trim(),
        zone: zone.trim() || "Salón Principal",
        capacity: Math.max(1, Number(capacity) || 4),
        displayOrder: Math.max(0, Number(displayOrder) || 0),
        isActive,
      };
      if (editingTable) {
        await dineInApi.updateTable(branch.id, editingTable.id, payload);
      } else {
        await dineInApi.createTable(branch.id, payload);
      }
      await queryClient.invalidateQueries({ queryKey: ["branch-tables-admin", branch.id] });
      await queryClient.invalidateQueries({ queryKey: ["branch-tables", branch.id] });
      resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (table: DiningTableLiveDto) => {
    if (!window.confirm(t("deleteConfirm", { name: table.name }))) return;
    setErrorMsg(null);
    try {
      await dineInApi.deleteTable(branch.id, table.id);
      await queryClient.invalidateQueries({ queryKey: ["branch-tables-admin", branch.id] });
      await queryClient.invalidateQueries({ queryKey: ["branch-tables", branch.id] });
      if (editingTable?.id === table.id) resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    }
  };

  const inputClass =
    "w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong focus:outline-none focus:ring-2 focus:ring-brand-primary";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-neutral-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-surface-card border border-surface-border rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-surface-border bg-surface-canvas flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-surface-card border border-surface-border flex items-center justify-center text-brand-primary shrink-0">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg sm:text-xl uppercase tracking-wide text-text-strong truncate">
                {t("title", { branchName: branch.name })}
              </h2>
              <p className="text-xs sm:text-sm text-text-muted truncate">{t("subtitle")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeAria")}
            className="h-11 w-11 rounded-full flex items-center justify-center text-text-muted hover:text-text-strong hover:bg-surface-card-hover cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 overscroll-contain">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-status-danger/10 border border-status-danger/30 text-status-danger text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="p-4 rounded-2xl bg-surface-canvas border border-surface-border space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-sans text-text-strong">
                {editingTable ? t("editTitle") : t("addTitle")}
              </h3>
              {editingTable && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-bold text-text-muted hover:text-text-strong cursor-pointer"
                >
                  {t("cancelEdit")}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  {t("nameLabel")}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("namePlaceholder")}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  {t("zoneLabel")}
                </label>
                <input
                  type="text"
                  required
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  placeholder={t("zonePlaceholder")}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  {t("capacityLabel")}
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  {t("orderLabel")}
                </label>
                <input
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-text-strong cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-surface-border"
                />
                <span>{t("activeLabel")}</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2 rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold uppercase tracking-wider font-sans cursor-pointer disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>{submitting ? t("saving") : t("saveButton")}</span>
              </button>
            </div>
          </form>

          {isLoading ? (
            <div className="py-8 flex justify-center text-text-muted">
              <Loader2 className="w-6 h-6 animate-spin text-brand-primary" />
            </div>
          ) : tables.length === 0 ? (
            <p className="text-center text-sm text-text-muted py-6">{t("emptyState")}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {tables.map((table) => (
                <div
                  key={table.id}
                  className="p-3.5 rounded-2xl bg-surface-canvas border border-surface-border flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-text-strong truncate">{table.name}</span>
                      {!table.isActive && (
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-text-muted">
                          {t("inactiveBadge")}
                        </span>
                      )}
                      {table.tableStatus !== "Available" && (
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-brand-primary/15 text-brand-primary">
                          {t("occupiedBadge")}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5">
                      <span>{table.zone}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Users className="w-3 h-3" />
                        {t("seatsCount", { count: table.capacity })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(table)}
                      className="h-9 w-9 rounded-full flex items-center justify-center text-text-muted hover:text-text-strong hover:bg-surface-card cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(table)}
                      disabled={table.tableStatus !== "Available"}
                      className="h-9 w-9 rounded-full flex items-center justify-center text-text-muted hover:text-status-danger hover:bg-surface-card cursor-pointer disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
