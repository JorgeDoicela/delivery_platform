'use client';

import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  KitchenOrderTicketDto,
  OrderStatus,
  DeliveryType,
  PaymentMethod,
  DriverDispatchMode,
  type BranchDriverDto,
} from '@/shared/types/api';
import { toIntlLocale } from '@/i18n/format';
import { ExternalLink, MapPin, MessageCircle } from 'lucide-react';
import { KitchenTicketActions } from './KitchenTicketActions';

interface KitchenTicketCardProps {
  order: KitchenOrderTicketDto;
  onAdvance: (orderId: string, nextStatus: OrderStatus, driverId?: string | null) => Promise<void>;
  onApproveTransfer?: (orderId: string, isApproved: boolean, rejectionReason?: string) => Promise<void>;
  onViewLocation?: (order: KitchenOrderTicketDto) => void;
  useKitchenWorkflow?: boolean;
  allowDirectCounterTakeoutDelivery?: boolean;
  allowDirectCounterDeliveryDispatch?: boolean;
  driverDispatchMode?: DriverDispatchMode;
  branchDrivers?: BranchDriverDto[];
  tenantName?: string;
}

function getOrderDisplayCode(order: KitchenOrderTicketDto): string {
  return order.orderNumber && order.orderNumber > 0
    ? String(order.orderNumber)
    : order.orderId.slice(0, 8);
}

function formatOrderCreatedTime(isoDate: string, intlLocale: string): string {
  const created = new Date(isoDate);
  if (Number.isNaN(created.getTime())) return '';

  const now = new Date();
  const isSameDay =
    created.getFullYear() === now.getFullYear() &&
    created.getMonth() === now.getMonth() &&
    created.getDate() === now.getDate();

  const timeStr = created.toLocaleTimeString(intlLocale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (isSameDay) {
    return timeStr;
  }

  const dateStr = created.toLocaleDateString(intlLocale, {
    day: 'numeric',
    month: 'short',
  });
  return `${dateStr}, ${timeStr}`;
}

function buildWhatsAppReceiptHref(
  order: KitchenOrderTicketDto,
  promptText: string
): string | null {
  const digits = (order.customerPhone || '').replace(/\D/g, '');
  if (!digits) return null;

  const normalized = digits.startsWith('0') && digits.length === 10
    ? `593${digits.slice(1)}`
    : digits;

  return `https://wa.me/${normalized}?text=${encodeURIComponent(promptText)}`;
}

export function KitchenTicketCard({
  order,
  onAdvance,
  onApproveTransfer,
  onViewLocation,
  useKitchenWorkflow = true,
  allowDirectCounterTakeoutDelivery = true,
  allowDirectCounterDeliveryDispatch = true,
  driverDispatchMode = DriverDispatchMode.DriverSelfClaim,
  branchDrivers = [],
  tenantName,
}: KitchenTicketCardProps) {
  const t = useTranslations('kitchen');
  const locale = useLocale();
  const intlLocale = toIntlLocale(locale);
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formatElapsedLabel = (totalMinutes: number): string => {
    if (totalMinutes < 1) return t('justReceived');
    if (totalMinutes < 60) return t('elapsedMinutes', { minutes: totalMinutes });
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (hours < 24) {
      return mins > 0
        ? t('elapsedHoursMinutes', { hours, minutes: mins })
        : t('elapsedHours', { hours });
    }
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0
      ? t('elapsedDaysHours', { days, hours: remHours })
      : t('elapsedDays', { days });
  };

  useEffect(() => {
    const calcElapsed = () => {
      const created = new Date(order.createdAt).getTime();
      const now = Date.now();
      const diffMs = Math.max(0, now - created);
      setElapsedMinutes(Math.floor(diffMs / 60000));
    };

    calcElapsed();
    const interval = setInterval(calcElapsed, 30000);
    return () => clearInterval(interval);
  }, [order.createdAt]);

  const handleAdvance = async (nextStatus: OrderStatus, driverId?: string | null) => {
    setIsSubmitting(true);
    try {
      await onAdvance(order.orderId, nextStatus, driverId);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async (isApproved: boolean) => {
    if (!onApproveTransfer) return;
    setIsSubmitting(true);
    try {
      await onApproveTransfer(order.orderId, isApproved);
    } finally {
      setIsSubmitting(false);
    }
  };

  let elapsedTextColor = 'text-text-muted';
  if (elapsedMinutes >= 25) {
    elapsedTextColor = 'text-status-danger font-bold';
  } else if (elapsedMinutes >= 15) {
    elapsedTextColor = 'text-brand-accent font-bold';
  }

  const isTakeout = order.deliveryType === DeliveryType.Takeout;
  const isDineIn = order.deliveryType === DeliveryType.DineIn;
  const isPendingValidation = order.status === OrderStatus.PendingValidation;
  const totalText = order.total && order.total > 0 ? ` ($${order.total.toFixed(2)})` : '';
  const storeText = tenantName ? ` - ${tenantName}` : '';
  const whatsAppReceiptHref = isPendingValidation
    ? buildWhatsAppReceiptHref(
        order,
        t('whatsAppReceiptPrompt', {
          customerName: order.customerName,
          orderCode: getOrderDisplayCode(order),
          totalText,
          storeText,
        })
      )
    : null;
  const createdTimeLabel = formatOrderCreatedTime(order.createdAt, intlLocale);
  const hasLocationInfo =
    !isTakeout &&
    !isDineIn &&
    (Boolean(order.addressStreet) ||
      (typeof order.deliveryLatitude === 'number' &&
        typeof order.deliveryLongitude === 'number'));

  return (
    <article className="bg-surface-card border border-surface-border rounded-2xl p-4 shadow-xs flex flex-col gap-3 transition-colors duration-200">
      {/* Cabecera limpia sin recuadros internos */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-mono text-base font-black text-text-strong tabular-nums">
            #{getOrderDisplayCode(order)}
          </span>
          <span className="text-text-subtle text-xs">·</span>
          <span
            className={`text-xs font-bold uppercase tracking-wider ${
              isDineIn
                ? 'text-brand-accent'
                : isTakeout
                  ? 'text-brand-primary'
                  : 'text-text-muted'
            }`}
          >
            {isDineIn
              ? `${order.diningTableName || order.customerName}${order.roundNumber ? ` · R${order.roundNumber}` : ''}`
              : isTakeout
                ? t('modeTakeout')
                : t('modeDelivery')}
          </span>
        </div>

        <div
          className="text-right text-xs tabular-nums shrink-0 leading-tight"
          title={t('receivedAtTitle', { time: createdTimeLabel })}
        >
          <span className={elapsedTextColor}>{formatElapsedLabel(elapsedMinutes)}</span>
          {createdTimeLabel && (
            <span className="text-text-subtle ml-1.5 font-mono">{createdTimeLabel}</span>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-bold text-base text-text-strong truncate">{order.customerName}</p>
          {order.total !== undefined && order.total > 0 && (
            <span className="font-mono font-black text-brand-primary text-lg tabular-nums shrink-0">
              ${order.total.toFixed(2)}
            </span>
          )}
        </div>

        {hasLocationInfo && (
          <div className="flex items-start justify-between gap-2 text-sm">
            <p className="text-text-muted leading-snug line-clamp-2 min-w-0">
              {order.addressStreet || t('gpsFallback')}
              {order.addressReference ? ` (${order.addressReference})` : ''}
            </p>
            {onViewLocation && (
              <button
                type="button"
                onClick={() => onViewLocation(order)}
                className="inline-flex items-center gap-1 text-sm font-bold text-brand-primary hover:underline shrink-0 cursor-pointer py-0.5"
              >
                <MapPin className="h-4 w-4" />
                <span>{t('viewMap')}</span>
              </button>
            )}
          </div>
        )}

        {order.paymentMethod === PaymentMethod.Cash &&
          order.changeDue !== undefined &&
          order.changeDue !== null &&
          order.changeDue > 0 && (
            <p className="text-sm text-brand-accent font-semibold">
              {t('changeDueLabel')}{' '}
              <strong className="font-mono font-black tabular-nums">
                ${order.changeDue.toFixed(2)}
              </strong>
            </p>
          )}

        {!isPendingValidation && order.paymentMethod === PaymentMethod.BankTransfer && (
          <p className="text-sm text-text-muted">
            {t('paymentLabel')}{' '}
            <span className="font-semibold text-text-strong">{t('transferMethodLabel')}</span>
          </p>
        )}
      </div>

      {isPendingValidation && (
        <div className="pt-2.5 border-t border-surface-border text-sm space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-brand-accent uppercase tracking-wider font-display">
              {t('transferMethodLabel')}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              {order.transferReceiptUrl && (
                <a
                  href={order.transferReceiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline font-display uppercase tracking-wide"
                >
                  {t('receiptLink')} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {whatsAppReceiptHref && (
                <a
                  href={whatsAppReceiptHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-status-success hover:underline font-display uppercase tracking-wide"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>
          <p className="text-sm text-text-muted leading-snug">
            {t('transferHint')}
          </p>
        </div>
      )}

      {/* Lista de Productos limpia */}
      <div className="pt-2.5 border-t border-surface-border space-y-2.5 flex-1 overflow-y-auto max-h-60">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex items-start gap-2.5">
            <span className="font-mono font-black text-brand-accent text-base w-7 text-right tabular-nums shrink-0">
              {item.quantity}x
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-text-strong text-base font-bold leading-snug">
                {item.productName}
                {item.guestLabel && (
                  <span className="ml-1.5 text-xs font-mono font-bold text-brand-primary">
                    [{item.guestLabel}]
                  </span>
                )}
              </p>
              {item.modifiers && item.modifiers.length > 0 && (
                <p className="mt-0.5 text-sm text-text-muted leading-snug">
                  {item.modifiers.map((m) => `+ ${m.modifierName}`).join(' · ')}
                </p>
              )}
              {item.notes && (
                <p className="mt-0.5 text-xs font-semibold text-brand-accent leading-snug">
                  {item.notes}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Acciones de Flujo */}
      <KitchenTicketActions
        status={order.status}
        isTakeout={isTakeout || isDineIn}
        isSubmitting={isSubmitting}
        useKitchenWorkflow={useKitchenWorkflow}
        allowDirectCounterTakeoutDelivery={allowDirectCounterTakeoutDelivery}
        allowDirectCounterDeliveryDispatch={allowDirectCounterDeliveryDispatch}
        driverDispatchMode={driverDispatchMode}
        branchDrivers={branchDrivers}
        onAdvance={handleAdvance}
        onApprove={onApproveTransfer ? handleApprove : undefined}
      />
    </article>
  );
}
