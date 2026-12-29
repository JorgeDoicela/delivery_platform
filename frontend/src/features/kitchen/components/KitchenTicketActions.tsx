'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  DriverDispatchMode,
  OrderStatus,
  type BranchDriverDto,
} from '@/shared/types/api';

interface KitchenTicketActionsProps {
  status: OrderStatus;
  isTakeout: boolean;
  isSubmitting: boolean;
  useKitchenWorkflow: boolean;
  allowDirectCounterTakeoutDelivery: boolean;
  allowDirectCounterDeliveryDispatch: boolean;
  driverDispatchMode: DriverDispatchMode;
  branchDrivers: BranchDriverDto[];
  onAdvance: (nextStatus: OrderStatus, driverId?: string | null) => Promise<void>;
  onApprove?: (isApproved: boolean) => Promise<void>;
}

export function KitchenTicketActions({
  status,
  isTakeout,
  isSubmitting,
  useKitchenWorkflow,
  allowDirectCounterTakeoutDelivery,
  allowDirectCounterDeliveryDispatch,
  driverDispatchMode,
  branchDrivers,
  onAdvance,
  onApprove,
}: KitchenTicketActionsProps) {
  const t = useTranslations('kitchen.actions');
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');

  const effectiveDriverId =
    selectedDriverId ||
    branchDrivers.find((d) => d.isAvailable)?.driverId ||
    branchDrivers[0]?.driverId ||
    '';

  const isPendingValidation = status === OrderStatus.PendingValidation;

  return (
    <div className="pt-1">
      {isPendingValidation && onApprove && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onApprove(false)}
            disabled={isSubmitting}
            className="flex-1 min-h-[48px] py-2.5 px-3 bg-surface-card hover:bg-surface-card-hover text-status-danger border border-status-danger/40 text-sm font-black uppercase tracking-wider font-display rounded-full transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {t('reject')}
          </button>
          <button
            type="button"
            onClick={() => onApprove(true)}
            disabled={isSubmitting}
            className="flex-1 min-h-[48px] py-2.5 px-3 bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {t('confirm')}
          </button>
        </div>
      )}

      {status === OrderStatus.Confirmed && (
        useKitchenWorkflow ? (
          <button
            type="button"
            onClick={() => onAdvance(OrderStatus.InKitchen)}
            disabled={isSubmitting}
            className="w-full min-h-[48px] py-2.5 px-4 bg-brand-primary hover:bg-brand-primary-hover text-white text-sm sm:text-base font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? t('starting') : t('startKitchen')}
          </button>
        ) : isTakeout && allowDirectCounterTakeoutDelivery ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => onAdvance(OrderStatus.ReadyForDelivery)}
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] py-2.5 px-3 bg-surface-card hover:bg-surface-card-hover text-text-strong border border-surface-border text-sm font-black uppercase tracking-wider font-display rounded-full transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? t('saving') : t('markReady')}
            </button>
            <button
              type="button"
              onClick={() => onAdvance(OrderStatus.Delivered)}
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] py-2.5 px-3 bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? t('delivering') : t('deliver')}
            </button>
          </div>
        ) : !isTakeout &&
          allowDirectCounterDeliveryDispatch &&
          driverDispatchMode === DriverDispatchMode.AutoAssignAvailableDriver ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => onAdvance(OrderStatus.ReadyForDelivery)}
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] py-2.5 px-3 bg-surface-card hover:bg-surface-card-hover text-text-strong border border-surface-border text-sm font-black uppercase tracking-wider font-display rounded-full transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? t('saving') : t('markReady')}
            </button>
            <button
              type="button"
              onClick={() => onAdvance(OrderStatus.OnTheWay)}
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] py-2.5 px-3 bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? t('dispatching') : t('dispatch')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAdvance(OrderStatus.ReadyForDelivery)}
            disabled={isSubmitting}
            className="w-full min-h-[48px] py-2.5 px-4 bg-brand-primary hover:bg-brand-primary-hover text-white text-sm sm:text-base font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? t('saving') : isTakeout ? t('readyCounter') : t('readyDelivery')}
          </button>
        )
      )}

      {status === OrderStatus.InKitchen && (
        <button
          type="button"
          onClick={() => onAdvance(OrderStatus.ReadyForDelivery)}
          disabled={isSubmitting}
          className="w-full min-h-[48px] py-2.5 px-4 bg-brand-primary hover:bg-brand-primary-hover text-white text-sm sm:text-base font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting ? t('saving') : isTakeout ? t('readyCounter') : t('readyDelivery')}
        </button>
      )}

      {status === OrderStatus.ReadyForDelivery && (
        isTakeout ? (
          <button
            type="button"
            onClick={() => onAdvance(OrderStatus.Delivered)}
            disabled={isSubmitting}
            className="w-full min-h-[48px] py-2.5 px-4 bg-status-success hover:bg-status-success/85 text-white text-sm sm:text-base font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? t('delivering') : t('deliverCounter')}
          </button>
        ) : driverDispatchMode === DriverDispatchMode.CounterAssignsDriver ? (
          <div className="space-y-2">
            {branchDrivers.length > 0 && (
              <select
                aria-label={t('selectDriverAria')}
                value={effectiveDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-surface-canvas border border-surface-border rounded-xl text-sm font-semibold text-text-strong focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                {branchDrivers.map((d) => (
                  <option key={d.driverId} value={d.driverId}>
                    {d.fullName}
                    {d.activeOrdersCount > 0
                      ? ` (${t('activeOrdersCount', { count: d.activeOrdersCount })})`
                      : ''}
                    {!d.isAvailable ? ` · ${t('driverUnavailable')}` : ''}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => onAdvance(OrderStatus.OnTheWay, effectiveDriverId || null)}
              disabled={isSubmitting || (branchDrivers.length > 0 && !effectiveDriverId)}
              className="w-full min-h-[48px] py-2.5 px-4 bg-status-success hover:bg-status-success/85 text-white text-sm sm:text-base font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? t('assigning') : t('assignAndDispatch')}
            </button>
          </div>
        ) : driverDispatchMode === DriverDispatchMode.DriverSelfClaim ? (
          <div className="space-y-2">
            <p className="text-xs text-text-muted text-center">
              {t('selfClaimHint')}
            </p>
            <button
              type="button"
              onClick={() => onAdvance(OrderStatus.OnTheWay)}
              disabled={isSubmitting}
              className="w-full min-h-[48px] py-2.5 px-4 bg-surface-card hover:bg-surface-card-hover text-text-strong border border-surface-border text-sm sm:text-base font-black uppercase tracking-wider font-display rounded-full transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? t('dispatching') : t('manualDispatch')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAdvance(OrderStatus.OnTheWay)}
            disabled={isSubmitting}
            className="w-full min-h-[48px] py-2.5 px-4 bg-status-success hover:bg-status-success/85 text-white text-sm sm:text-base font-black uppercase tracking-wider font-display rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? t('dispatching') : t('dispatchToDriver')}
          </button>
        )
      )}
    </div>
  );
}
