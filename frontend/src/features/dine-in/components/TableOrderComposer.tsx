"use client";

import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  Receipt,
  ArrowRightLeft,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import {
  OrderStatus,
  type DiningTableLiveDto,
  type MenuProductDto,
} from "@/shared/types/api";
import { useMenuQuery } from "@/features/catalog";
import { formatCurrency } from "@/shared/lib/utils";
import { dineInApi } from "../api/dineInApi";
import { TableItemOptionsModal } from "./TableItemOptionsModal";
import { TableMenuCatalogPanel } from "./TableMenuCatalogPanel";
import { TableRoundDraftPanel } from "./TableRoundDraftPanel";
import { TableAccountSummaryPanel } from "./TableAccountSummaryPanel";

export interface DraftRoundItem {
  draftId: string;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  selectedModifierOptionIds: number[];
  modifierNames: string[];
  guestLabel: string;
  notes: string;
}

interface TableOrderComposerProps {
  orderId: string;
  availableTables: DiningTableLiveDto[];
  onBack: () => void;
  onOpenPreBill?: (orderId: string) => void;
}

export function TableOrderComposer({
  orderId,
  availableTables,
  onBack,
  onOpenPreBill,
}: TableOrderComposerProps) {
  const t = useTranslations("dinein.salon");
  const queryClient = useQueryClient();
  const { data: menu } = useMenuQuery(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ["table-order-detail", orderId],
    queryFn: () => dineInApi.getOrderDetail(orderId),
    refetchInterval: 15000,
  });

  const [mobileTab, setMobileTab] = useState<"menu" | "account">("menu");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("__ALL__");
  const [draftItems, setDraftItems] = useState<DraftRoundItem[]>([]);
  const [configuringProduct, setConfiguringProduct] = useState<MenuProductDto | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transferTargetId, setTransferTargetId] = useState<string>("");
  const [showTransfer, setShowTransfer] = useState(false);

  const categories = useMemo(() => menu?.categories ?? [], [menu?.categories]);
  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .filter((c) => selectedCategory === "__ALL__" || c.categoryName === selectedCategory)
      .flatMap((c) => c.products.filter((p) => p.isActive))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }, [categories, selectedCategory, search]);

  const nextRoundNumber = useMemo(() => {
    if (!order || order.items.length === 0) return 1;
    return Math.max(...order.items.map((i) => i.roundNumber)) + 1;
  }, [order]);

  const addDraftItem = (item: Omit<DraftRoundItem, "draftId">) => {
    setDraftItems((prev) => {
      const keyMatch = prev.find(
        (d) =>
          d.productId === item.productId &&
          d.guestLabel === item.guestLabel &&
          d.notes === item.notes &&
          d.selectedModifierOptionIds.join(",") === item.selectedModifierOptionIds.join(",")
      );
      if (keyMatch) {
        return prev.map((d) =>
          d.draftId === keyMatch.draftId ? { ...d, quantity: d.quantity + item.quantity } : d
        );
      }
      return [...prev, { ...item, draftId: `${Date.now()}-${Math.random()}` }];
    });
  };

  const quickAddProduct = (product: MenuProductDto) => {
    const hasRequiredMods = product.modifierGroups.some((g) => g.isRequired);
    if (hasRequiredMods) {
      setConfiguringProduct(product);
      return;
    }
    addDraftItem({
      productId: product.id,
      productName: product.name,
      unitPrice: product.basePrice,
      quantity: 1,
      selectedModifierOptionIds: [],
      modifierNames: [],
      guestLabel: "",
      notes: "",
    });
  };

  const updateDraftQty = (draftId: string, delta: number) => {
    setDraftItems((prev) =>
      prev
        .map((d) => (d.draftId === draftId ? { ...d, quantity: d.quantity + delta } : d))
        .filter((d) => d.quantity > 0)
    );
  };

  const handleSendRound = async () => {
    if (draftItems.length === 0) return;
    setIsSending(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await dineInApi.addRound(orderId, {
        items: draftItems.map((d) => ({
          productId: d.productId,
          quantity: d.quantity,
          selectedModifierOptionIds: d.selectedModifierOptionIds,
          guestLabel: d.guestLabel || null,
          notes: d.notes || null,
        })),
      });
      setDraftItems([]);
      setNotice(t("roundSentSuccess", { round: res.roundNumber }));
      await queryClient.invalidateQueries({ queryKey: ["table-order-detail", orderId] });
      await queryClient.invalidateQueries({ queryKey: ["branch-tables"] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setIsSending(false);
    }
  };

  const handleRequestBill = async () => {
    setErrorMsg(null);
    try {
      await dineInApi.requestBill(orderId);
      setNotice(t("billRequestedNotice"));
      await queryClient.invalidateQueries({ queryKey: ["table-order-detail", orderId] });
      await queryClient.invalidateQueries({ queryKey: ["branch-tables"] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    }
  };

  const handleTransfer = async () => {
    if (!transferTargetId) return;
    setErrorMsg(null);
    try {
      await dineInApi.transferTable(orderId, Number(transferTargetId));
      setShowTransfer(false);
      setTransferTargetId("");
      await queryClient.invalidateQueries({ queryKey: ["table-order-detail", orderId] });
      await queryClient.invalidateQueries({ queryKey: ["branch-tables"] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    }
  };

  const handleCancelItem = async (itemId: string) => {
    setErrorMsg(null);
    try {
      await dineInApi.cancelItem(orderId, itemId);
      await queryClient.invalidateQueries({ queryKey: ["table-order-detail", orderId] });
      await queryClient.invalidateQueries({ queryKey: ["branch-tables"] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    }
  };

  if (isLoading || !order) {
    return (
      <div className="py-16 flex justify-center text-text-muted">
        <Loader2 className="w-7 h-7 animate-spin text-brand-primary" />
      </div>
    );
  }

  const draftCount = draftItems.reduce((acc, i) => acc + i.quantity, 0);
  const activeCount = order.items
    .filter((i) => i.kitchenStatus !== OrderStatus.Cancelled)
    .reduce((acc, i) => acc + i.quantity, 0);

  return (
    <div className="space-y-4 w-full">
      {/* Cabecera de Mesa Activa */}
      <div className="bg-surface-card border border-surface-border rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="h-11 w-11 rounded-full bg-surface-canvas border border-surface-border flex items-center justify-center text-text-strong hover:bg-surface-card-hover cursor-pointer shrink-0"
            aria-label={t("backToTables")}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-2xl uppercase tracking-normal text-text-strong truncate">
                {order.tableName}
              </h2>
              <span className="font-mono text-xs font-bold text-text-muted">#{order.orderNumber}</span>
            </div>
            <p className="text-xs sm:text-sm text-text-muted">
              {order.tableZone} · {t("guestsLabel", { count: order.guestCount })} ·{" "}
              <strong className="font-mono text-brand-primary">{formatCurrency(order.balanceDue)}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenPreBill && (
            <button
              type="button"
              onClick={() => onOpenPreBill(order.orderId)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-surface-canvas border border-surface-border text-xs font-bold uppercase tracking-wider text-text-strong hover:bg-surface-card-hover cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-brand-primary" />
              <span>{t("preBillCta")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowTransfer((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-surface-canvas border border-surface-border text-xs font-bold uppercase tracking-wider text-text-strong hover:bg-surface-card-hover cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>{t("transferCta")}</span>
          </button>
          <button
            type="button"
            onClick={handleRequestBill}
            disabled={order.total <= 0}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-brand-accent text-neutral-950 text-xs font-bold uppercase tracking-wider font-sans cursor-pointer disabled:opacity-40"
          >
            <span>{t("requestBillCta")}</span>
          </button>
        </div>
      </div>

      {showTransfer && (
        <div className="bg-surface-card border border-surface-border rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <select
            value={transferTargetId}
            onChange={(e) => setTransferTargetId(e.target.value)}
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong"
          >
            <option value="">{t("transferSelectPlaceholder")}</option>
            {availableTables.map((tb) => (
              <option key={tb.id} value={tb.id}>
                {tb.name} ({tb.zone})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleTransfer}
            disabled={!transferTargetId}
            className="min-h-[44px] px-5 py-2 rounded-full bg-brand-primary text-white text-xs font-bold uppercase tracking-wider font-sans cursor-pointer disabled:opacity-40"
          >
            {t("transferConfirm")}
          </button>
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-2xl bg-status-success/15 border border-status-success/40 text-status-success text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-status-danger/15 border border-status-danger/40 text-status-danger text-sm font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Tabs Móvil (< lg) */}
      <div className="flex lg:hidden gap-1.5 p-1 bg-surface-card border border-surface-border rounded-2xl">
        <button
          type="button"
          onClick={() => setMobileTab("menu")}
          className={`flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold uppercase font-sans tracking-wide cursor-pointer ${
            mobileTab === "menu" ? "bg-brand-primary text-white" : "text-text-muted"
          }`}
        >
          {t("tabMenu")} {draftCount > 0 ? `(${draftCount})` : ""}
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("account")}
          className={`flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold uppercase font-sans tracking-wide cursor-pointer ${
            mobileTab === "account" ? "bg-brand-primary text-white" : "text-text-muted"
          }`}
        >
          {t("tabAccount", { count: activeCount })}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <TableMenuCatalogPanel
          categories={categories}
          filteredProducts={filteredProducts}
          search={search}
          selectedCategory={selectedCategory}
          visibleOnMobile={mobileTab === "menu"}
          onSearchChange={setSearch}
          onCategoryChange={setSelectedCategory}
          onConfigureProduct={setConfiguringProduct}
          onQuickAddProduct={quickAddProduct}
        />

        {/* Columna Derecha: Borrador de Ronda + Cuenta Consolidada */}
        <div className="lg:col-span-5 space-y-4">
          <TableRoundDraftPanel
            draftItems={draftItems}
            nextRoundNumber={nextRoundNumber}
            isSending={isSending}
            visibleOnMobile={mobileTab === "menu"}
            onUpdateQty={updateDraftQty}
            onSendRound={handleSendRound}
          />
          <TableAccountSummaryPanel
            order={order}
            visibleOnMobile={mobileTab === "account"}
            onCancelItem={handleCancelItem}
          />
        </div>
      </div>

      <TableItemOptionsModal
        product={configuringProduct}
        onClose={() => setConfiguringProduct(null)}
        onAdd={(configured) => {
          addDraftItem(configured);
          setConfiguringProduct(null);
        }}
      />
    </div>
  );
}
