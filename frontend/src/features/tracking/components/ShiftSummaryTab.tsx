'use client';

import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { toIntlLocale } from '@/i18n/format';
import {
  DollarSign,
  Clock,
  MapPin,
  ShieldCheck,
  CreditCard,
  AlertCircle,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth';
import { useTenantRoutes } from '@/shared/lib/tenant-routing';
import { DriverProfileResponse, DriverShiftSummaryDto, DriverOrderDto, PaymentMethod } from '@/shared/types/api';

interface ShiftSummaryTabProps {
  profile: DriverProfileResponse | null;
  shiftSummary: DriverShiftSummaryDto;
  deliveredToday: DriverOrderDto[];
}

export function ShiftSummaryTab({
  profile,
  shiftSummary,
  deliveredToday,
}: ShiftSummaryTabProps) {
  const t = useTranslations('driver.shiftTab');
  const locale = useLocale();
  const intlLocale = toIntlLocale(locale);
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const routes = useTenantRoutes();

  const handleLogout = async () => {
    await logout();
    router.push(routes.getLoginHref());
  };
  return (
    <div className="space-y-4 w-full">
      <div className="space-y-1.5 pb-3 border-b border-surface-border text-sm">
        <div className="flex items-center justify-between py-1.5">
          <span className="text-text-muted">{t('completedToday')}</span>
          <span className="font-mono font-bold text-text-strong text-base">{t('ordersCount', { count: shiftSummary.completedCount })}</span>
        </div>
        <div className="flex items-center justify-between py-1.5">
          <span className="text-text-muted">{t('cashToSettle')}</span>
          <span className="font-mono font-bold text-status-success text-base">${shiftSummary.cashCollected.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between py-1.5">
          <span className="text-text-muted">{t('freightEarnings')}</span>
          <span className="font-mono font-bold text-brand-accent text-base">${shiftSummary.totalEarnings.toFixed(2)}</span>
        </div>
      </div>

      {shiftSummary.cashCollected > 0 && (
        <div className="bg-surface-canvas border border-surface-border rounded-2xl p-4 flex items-start gap-3 text-sm">
          <AlertCircle className="w-5 h-5 text-status-warning shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-text-strong">{t('settlementTitle')}</p>
            <p className="text-text-muted mt-0.5 leading-relaxed">
              {t('settlementBody', { amount: shiftSummary.cashCollected.toFixed(2) })}
            </p>
          </div>
        </div>
      )}

      <div className="border-0 sm:border sm:border-surface-border rounded-none sm:rounded-3xl bg-transparent sm:bg-surface-card p-0 sm:p-6 shadow-none sm:shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <h3 className="font-display font-bold text-lg sm:text-xl uppercase tracking-normal text-text-strong">
            {t('todayHistory', { count: deliveredToday.length })}
          </h3>
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
            {new Date().toLocaleDateString(intlLocale, { weekday: 'short', day: 'numeric', month: 'short' })}
          </span>
        </div>

        {deliveredToday.length === 0 ? (
          <div className="py-6 sm:py-8 text-center text-text-muted text-sm">
            {t('noCompletedYet')}
          </div>
        ) : (
          <div className="space-y-3">
            {deliveredToday.map((order) => {
              const isCash = Number(order.paymentMethod) === PaymentMethod.Cash;
              const deliveryTime = order.deliveredAt
                ? new Date(order.deliveredAt).toLocaleTimeString(intlLocale, { hour: '2-digit', minute: '2-digit' })
                : t('todayFallback');

              return (
                <div
                  key={order.orderId}
                  className="bg-surface-canvas border border-surface-border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-text-strong">
                        #{order.orderNumber || order.orderId.slice(0, 8)}
                      </span>
                      <span className="text-text-muted">•</span>
                      <span className="text-text-muted flex items-center gap-1 font-mono text-xs">
                        <Clock className="w-3.5 h-3.5" />
                        {deliveryTime}
                      </span>
                    </div>
                    <p className="font-medium text-text-strong truncate">{order.customerName}</p>
                    <p className="text-text-muted text-xs truncate flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-brand-primary" />
                      {order.addressStreet}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-border">
                    <span className="font-mono font-bold text-lg text-text-strong">
                      ${order.total.toFixed(2)}
                    </span>
                    {isCash ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-status-warning/15 text-status-warning border border-status-warning/30 flex items-center gap-1">
                        <DollarSign className="w-3 h-3" />
                        {t('cashLabel')}
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-status-info/15 text-status-info border border-status-info/30 flex items-center gap-1">
                        <CreditCard className="w-3 h-3" />
                        {t('digitalLabel')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {profile && (
        <div className="border-0 sm:border sm:border-surface-border rounded-none sm:rounded-2xl bg-transparent sm:bg-surface-card p-0 sm:p-5 shadow-none sm:shadow-xs space-y-3 text-sm">
          <div className="flex items-center gap-2 pb-2 border-b border-surface-border">
            <ShieldCheck className="w-5 h-5 text-brand-primary" />
            <h4 className="font-bold text-text-strong uppercase tracking-wider text-sm">
              {t('profileHeading')}
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-text-muted">
            <div>
              <span className="text-xs block">{t('fullName')}</span>
              <span className="font-bold text-text-strong">{profile.fullName}</span>
            </div>
            <div>
              <span className="text-xs block">{t('vehicle')}</span>
              <span className="font-bold text-text-strong">
                {profile.vehicleType} {profile.licensePlate ? `(${profile.licensePlate})` : ''}
              </span>
            </div>
            <div>
              <span className="text-xs block">{t('phone')}</span>
              <span className="font-mono font-bold text-text-strong">{profile.phone || t('unregistered')}</span>
            </div>
            <div>
              <span className="text-xs block">{t('branch')}</span>
              <span className="font-bold text-text-strong">{profile.branchName || t('multiBranch')}</span>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 py-3.5 px-5 min-h-[48px] rounded-full border border-surface-border bg-surface-card hover:bg-surface-card-hover text-text-muted hover:text-red-600 text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
      >
        <LogOut className="w-4 h-4" />
        <span>{t('endShiftCta')}</span>
      </button>
    </div>
  );
}
