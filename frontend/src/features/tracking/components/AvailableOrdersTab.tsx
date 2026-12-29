'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toIntlLocale } from '@/i18n/format';
import {
  MapPin,
  Clock,
  DollarSign,
  CreditCard,
  ChefHat,
  ChevronRight,
} from 'lucide-react';
import { DriverOrderDto, PaymentMethod } from '@/shared/types/api';

interface AvailableOrdersTabProps {
  availableOrders: DriverOrderDto[];
  onClaimOrder: (orderId: string) => Promise<boolean>;
}

export function AvailableOrdersTab({
  availableOrders,
  onClaimOrder,
}: AvailableOrdersTabProps) {
  const t = useTranslations('driver.availableTab');
  const locale = useLocale();
  const intlLocale = toIntlLocale(locale);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const handleClaim = async (orderId: string) => {
    setClaimingId(orderId);
    try {
      await onClaimOrder(orderId);
    } finally {
      setClaimingId(null);
    }
  };

  if (availableOrders.length === 0) {
    return (
      <div className="border-0 sm:border sm:border-surface-border rounded-none sm:rounded-3xl bg-transparent sm:bg-surface-card p-6 sm:p-12 text-center shadow-none sm:shadow-xs space-y-4">
        <ChefHat className="w-12 h-12 text-brand-primary/60 mx-auto" strokeWidth={1.5} />
        <div>
          <h3 className="font-display font-black text-2xl uppercase tracking-tight text-text-strong">
            {t('emptyTitle')}
          </h3>
          <p className="text-sm text-text-muted max-w-sm mx-auto mt-1 leading-relaxed">
            {t('emptyDescription')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 w-full">
      <div className="flex items-center justify-between px-1">
        <span className="text-sm font-bold uppercase tracking-wider text-text-muted">
          {t('readyForDispatch', { count: availableOrders.length })}
        </span>
      </div>

      <div className="space-y-3">
        {availableOrders.map((order) => {
          const isCash = Number(order.paymentMethod) === PaymentMethod.Cash;
          const isClaiming = claimingId === order.orderId;
          const totalItems = order.items ? order.items.reduce((acc, i) => acc + i.quantity, 0) : 0;

          return (
            <div
              key={order.orderId}
              className="bg-surface-card border border-surface-border hover:border-brand-primary/40 rounded-3xl p-5 space-y-4 shadow-xs transition-all duration-200"
            >
              {/* Encabezado de la comanda */}
              <div className="flex items-center justify-between pb-3 border-b border-surface-border">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                      {order.branchName}
                    </span>
                    <span className="text-text-muted text-xs">•</span>
                    <span className="text-xs font-mono text-text-muted flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(order.createdAt).toLocaleTimeString(intlLocale, { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <h3 className="text-2xl font-black uppercase tracking-tight text-text-strong font-display mt-0.5">
                    {t('orderHeading', { code: order.orderNumber || order.orderId.slice(0, 8) })}
                  </h3>
                </div>

                {isCash ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-status-warning/15 text-status-warning border border-status-warning/30 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5" />
                    {t('collectBadge', { amount: order.total.toFixed(2) })}
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-status-info/15 text-status-info border border-status-info/30 flex items-center gap-1">
                    <CreditCard className="w-3.5 h-3.5" />
                    {t('paidBadge')}
                  </span>
                )}
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-bold text-text-strong text-base">{order.customerName}</p>
                    <p className="text-text-base mt-0.5">{order.addressStreet}</p>
                    {order.addressReference && (
                      <p className="text-text-muted text-xs mt-0.5">
                        {t('refPrefix', { reference: order.addressReference })}
                      </p>
                    )}
                  </div>
                </div>

                {order.items && order.items.length > 0 && (
                  <div className="bg-surface-canvas rounded-xl p-3 border border-surface-border text-xs text-text-muted">
                    <span className="font-bold text-text-strong">{t('itemsPrefix', { count: totalItems })} </span>
                    {order.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-surface-border">
                <div>
                  <span className="text-xs text-text-muted block">{t('orderTotalLabel')}</span>
                  <span className="font-mono font-bold text-text-strong text-lg">
                    ${order.total.toFixed(2)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleClaim(order.orderId)}
                  disabled={isClaiming}
                  className="flex items-center gap-1.5 px-6 py-3 min-h-[46px] bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-bold uppercase tracking-wider rounded-full transition-all active:scale-95 disabled:opacity-50 shadow-md cursor-pointer"
                >
                  <span>{isClaiming ? t('claiming') : t('claimCta')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
