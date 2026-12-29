"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { DriverDispatchMode } from "@/shared/types/api";

export type TriStateMode = "inherit" | "enabled" | "disabled";
export type DispatchModeOverrideOption = "inherit" | "1" | "2" | "3";

interface BranchWorkflowOverridesSectionProps {
  kitchenWorkflowMode: TriStateMode;
  onKitchenWorkflowModeChange: (value: TriStateMode) => void;
  directTakeoutMode: TriStateMode;
  onDirectTakeoutModeChange: (value: TriStateMode) => void;
  directDeliveryMode: TriStateMode;
  onDirectDeliveryModeChange: (value: TriStateMode) => void;
  driverDispatchMode: DispatchModeOverrideOption;
  onDriverDispatchModeChange: (value: DispatchModeOverrideOption) => void;
  dineInMode: TriStateMode;
  onDineInModeChange: (value: TriStateMode) => void;
}

export function BranchWorkflowOverridesSection({
  kitchenWorkflowMode,
  onKitchenWorkflowModeChange,
  directTakeoutMode,
  onDirectTakeoutModeChange,
  directDeliveryMode,
  onDirectDeliveryModeChange,
  driverDispatchMode,
  onDriverDispatchModeChange,
  dineInMode,
  onDineInModeChange,
}: BranchWorkflowOverridesSectionProps) {
  const tDineIn = useTranslations("dinein.override");
  const selectClass =
    "w-full min-h-[44px] px-3.5 py-2.5 bg-surface-canvas border border-surface-border rounded-xl text-sm sm:text-base font-semibold text-text-strong focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:opacity-50";

  return (
    <div className="pt-2 border-t border-surface-border space-y-3">
      <div>
        <span className="text-sm font-bold text-text-strong block font-display uppercase tracking-wider">
          Flujo Operativo y Despacho de Repartidores
        </span>
        <span className="text-sm text-text-muted block">
          Sobrescribe las reglas de cocina, mostrador y asignación de motorizados solo para esta sucursal.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
            Rol y Pantalla de Cocina
          </label>
          <select
            value={kitchenWorkflowMode}
            onChange={(e) => onKitchenWorkflowModeChange(e.target.value as TriStateMode)}
            className={selectClass}
          >
            <option value="inherit">Heredar de la marca</option>
            <option value="enabled">Usar Cocina (KDS)</option>
            <option value="disabled">Solo Mostrador (sin Cocina)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
            Despacho de Repartidores
          </label>
          <select
            value={driverDispatchMode}
            onChange={(e) =>
              onDriverDispatchModeChange(e.target.value as DispatchModeOverrideOption)
            }
            className={selectClass}
          >
            <option value="inherit">Heredar de la marca</option>
            <option value={String(DriverDispatchMode.DriverSelfClaim)}>
              Auto-toma por repartidor
            </option>
            <option value={String(DriverDispatchMode.AutoAssignAvailableDriver)}>
              Asignación automática (disponible)
            </option>
            <option value={String(DriverDispatchMode.CounterAssignsDriver)}>
              Caja asigna manualmente
            </option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
            Retiros en Mostrador (Takeout)
          </label>
          <select
            value={directTakeoutMode}
            onChange={(e) => onDirectTakeoutModeChange(e.target.value as TriStateMode)}
            disabled={kitchenWorkflowMode === "enabled"}
            className={selectClass}
          >
            <option value="inherit">Heredar de la marca</option>
            <option value="enabled">Entrega directa o en 2 pasos</option>
            <option value="disabled">Exigir marcar Listo antes</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
            Despacho Directo Delivery
          </label>
          <select
            value={directDeliveryMode}
            onChange={(e) => onDirectDeliveryModeChange(e.target.value as TriStateMode)}
            disabled={kitchenWorkflowMode === "enabled"}
            className={selectClass}
          >
            <option value="inherit">Heredar de la marca</option>
            <option value="enabled">Permitir despacho directo (1 clic)</option>
            <option value="disabled">Exigir marcar Listo antes</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
            {tDineIn("label")}
          </label>
          <select
            value={dineInMode}
            onChange={(e) => onDineInModeChange(e.target.value as TriStateMode)}
            className={selectClass}
          >
            <option value="inherit">{tDineIn("inherit")}</option>
            <option value="enabled">{tDineIn("enabled")}</option>
            <option value="disabled">{tDineIn("disabled")}</option>
          </select>
        </div>
      </div>
    </div>
  );
}
