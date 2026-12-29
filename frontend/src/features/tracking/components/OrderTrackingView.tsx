'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { DeliveryType, OrderStatus, PaymentMethod } from '@/shared/types/api';
import { ArrowLeft, Clock, Truck, AlertCircle, RefreshCw, Lock, LogIn, ShieldAlert } from 'lucide-react';
import { StatusTimeline } from './StatusTimeline';
import { OrderMap } from './OrderMap';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { useTenantRoutes } from '@/shared/lib/tenant-routing';
import { formatCurrency } from '@/shared/lib/utils';

interface OrderTrackingViewProps {
  orderId: string;
}

export function OrderTrackingView({ orderId }: OrderTrackingViewProps) {
  const t = useTranslations('tracking.detail');
  const tOrders = useTranslations('tracking.orders');
  const router = useRouter();
  const routes = useTenantRoutes();
  const { order, loading, error, driverLocation, refresh } = useOrderTracking({ orderId });

  const statusLabels: Record<OrderStatus, string> = {
    [OrderStatus.Created]: t('statusLabels.created'),
    [OrderStatus.PendingValidation]: t('statusLabels.pendingValidation'),
    [OrderStatus.Confirmed]: t('statusLabels.confirmed'),
    [OrderStatus.InKitchen]: t('statusLabels.inKitchen'),
    [OrderStatus.ReadyForDelivery]: t('statusLabels.ready'),
    [OrderStatus.OnTheWay]: t('statusLabels.onTheWay'),
    [OrderStatus.Delivered]: t('statusLabels.delivered'),
    [OrderStatus.Cancelled]: t('statusLabels.cancelled'),
  };

  const getCustomerStatusMessage = (status: OrderStatus, deliveryType?: DeliveryType): string => {
    const isTakeout = deliveryType === DeliveryType.Takeout;
    switch (status) {
      case OrderStatus.Created:
        return t('statusMessages.created');
      case OrderStatus.PendingValidation:
        return t('statusMessages.pendingValidation');
      case OrderStatus.Confirmed:
        return t('statusMessages.confirmed');
      case OrderStatus.InKitchen:
        return t('statusMessages.inKitchen');
      case OrderStatus.ReadyForDelivery:
        return isTakeout ? t('statusMessages.readyTakeout') : t('statusMessages.readyDelivery');
      case OrderStatus.OnTheWay:
        return t('statusMessages.onTheWay');
      case OrderStatus.Delivered:
        return isTakeout ? t('statusMessages.deliveredTakeout') : t('statusMessages.deliveredDelivery');
      case OrderStatus.Cancelled:
        return t('statusMessages.cancelled');
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-text-muted">
        <RefreshCw className="h-8 w-8 animate-spin text-brand-primary mb-4" />
        <p className="text-sm font-medium">{t('loading')}</p>
      </div>
    );
  }

  if (error || !order) {
    if (error === 'AUTH_REQUIRED') {
      return (
        <div className="max-w-xl mx-auto my-12 p-8 bg-surface-card border border-surface-border rounded-3xl text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-surface-canvas border border-surface-border text-brand-primary mx-auto flex items-center justify-center">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-wide font-display text-text-strong">
            {t('authTitle')}
          </h2>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed">
            {t('authBody')}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => router.push(routes.getLoginHref({ redirect: routes.getPedidosHref(orderId) }))}
              className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] bg-brand-primary hover:bg-brand-primary-hover text-white text-sm uppercase tracking-wider rounded-full font-black transition-all shadow-md active:scale-95 cursor-pointer font-display"
            >
              <LogIn className="h-4 w-4" />
              <span>{tOrders('signIn')}</span>
            </button>
            <button
              onClick={() => router.push(routes.getPedidosHref())}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] bg-surface-card hover:bg-surface-card-hover border border-surface-border text-text-strong text-sm uppercase tracking-wider rounded-full font-bold transition-all active:scale-95 cursor-pointer font-display"
            >
              <span>{t('backToMyOrders')}</span>
            </button>
          </div>
        </div>
      );
    }

    if (error === 'FORBIDDEN') {
      return (
        <div className="max-w-xl mx-auto my-12 p-8 bg-surface-card border border-status-danger/30 rounded-3xl text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-status-danger/10 text-status-danger mx-auto flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-wide font-display text-text-strong">
            {t('forbiddenTitle')}
          </h2>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed">
            {t('forbiddenBody')}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => router.push(routes.getPedidosHref())}
              className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] bg-brand-primary hover:bg-brand-primary-hover text-white text-sm uppercase tracking-wider rounded-full font-black transition-all shadow-md active:scale-95 cursor-pointer font-display"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t('backToMyOrders')}</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-xl mx-auto my-12 p-8 bg-surface-card border border-surface-border rounded-3xl text-center shadow-lg">
        <AlertCircle className="h-10 w-10 text-status-danger mx-auto mb-3" />
        <h2 className="text-2xl font-black uppercase tracking-wide font-display text-text-strong mb-2">
          {t('errorTitle')}
        </h2>
        <p className="text-sm sm:text-base text-text-muted mb-6">{error || t('errorNotFound')}</p>
        <div className="flex justify-center gap-3">
          <button
            onClick={() => refresh()}
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] bg-surface-card hover:bg-surface-card-hover border border-surface-border text-text-strong text-sm uppercase tracking-wider rounded-full font-bold transition-all active:scale-95"
          >
            <RefreshCw className="h-4 w-4" />
            {t('retry')}
          </button>
          <button
            onClick={() => router.push(routes.getHomeHref())}
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] bg-brand-primary hover:bg-brand-primary-hover text-white text-sm uppercase tracking-wider rounded-full font-black transition-all shadow-md active:scale-95 cursor-pointer font-display"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('backToMenu')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <button
        onClick={() => router.push(routes.getHomeHref())}
        className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-text-muted hover:text-brand-primary transition-colors cursor-pointer py-1"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('backToMenu')}
      </button>

      {/* Grid de 2 Columnas para Ancho Completo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Columna Izquierda: Estado del Pedido + Mapa Vectorial */}
        <div className="lg:col-span-7 space-y-5 sm:space-y-6">
          <div className="sm:bg-surface-card sm:border sm:border-surface-border sm:rounded-3xl sm:p-6 sm:shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 border-b border-surface-border-subtle">
              <div>
                <span className="text-sm font-bold uppercase tracking-wider text-brand-primary">
                  {order.branchName}
                </span>
                <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-text-strong font-display mt-1">
                  {tOrders('orderNumber', {
                    number: order.orderNumber && order.orderNumber > 0 ? order.orderNumber : order.orderId.slice(0, 8),
                  })}
                </h1>
                <p className="text-sm text-text-muted mt-1">
                  {t('customerLabel')} <strong className="text-text-strong">{order.customerName}</strong> ({order.customerPhone})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider ${
                    order.status === OrderStatus.Cancelled
                      ? 'bg-status-danger/15 text-status-danger border border-status-danger/30'
                      : order.status === OrderStatus.Delivered
                      ? 'bg-status-success/15 text-status-success border border-status-success/30'
                      : 'bg-neutral-900 text-white border border-neutral-800'
                  }`}
                >
                  {statusLabels[order.status as OrderStatus] || t('statusFallback', { status: order.status })}
                </span>
              </div>
            </div>

            {/* Stepper de Progreso */}
            <StatusTimeline
              status={order.status as OrderStatus}
              useKitchenWorkflow={order.useKitchenWorkflow ?? true}
              deliveryType={order.deliveryType}
            />

            {/* Mensaje breve y claro para el cliente */}
            {getCustomerStatusMessage(order.status as OrderStatus, order.deliveryType) && (
              <p className="mt-4 text-sm text-text-muted text-center font-medium">
                {getCustomerStatusMessage(order.status as OrderStatus, order.deliveryType)}
              </p>
            )}
          </div>

          {/* Mapa de Rastreo Vectorial MapLibre GL JS */}
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <Truck className="h-5 w-5 text-brand-primary animate-pulse" />
              <h2 className="text-base font-bold text-text-strong uppercase tracking-wider font-display">
                {t('liveRouteTitle')}
              </h2>
            </div>
            <OrderMap
              origin={
                order.branchLatitude && order.branchLongitude
                  ? {
                      latitude: order.branchLatitude,
                      longitude: order.branchLongitude,
                      label: order.branchName,
                    }
                  : undefined
              }
              destination={
                order.deliveryLatitude && order.deliveryLongitude
                  ? { latitude: order.deliveryLatitude, longitude: order.deliveryLongitude }
                  : undefined
              }
              driverLocation={driverLocation}
            />
          </div>
        </div>

        {/* Columna Derecha: Detalle de Productos */}
        <div className="lg:col-span-5 bg-surface-card border border-surface-border rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-sm">
          <h2 className="text-base font-bold text-text-strong uppercase tracking-wider font-display mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-text-muted" />
            {t('itemsSummaryTitle')}
          </h2>
          <div className="space-y-4 divide-y divide-surface-border-subtle">
            {order.items.map((item) => (
              <div key={item.id} className="pt-3 first:pt-0 flex justify-between items-start text-base">
                <div>
                  <p className="text-text-strong font-bold">
                    {item.quantity}x {item.productName}
                  </p>
                  {item.modifiers && item.modifiers.length > 0 && (
                    <ul className="text-sm text-text-muted mt-1 list-disc list-inside space-y-0.5">
                      {item.modifiers.map((m) => (
                        <li key={m.id}>
                          {m.modifierName} {m.price > 0 && `(+${formatCurrency(m.price)})`}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <span className="font-mono font-bold text-text-strong text-base tabular-nums">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-surface-border-subtle mt-6 pt-4 space-y-2 text-sm sm:text-base text-text-muted">
            <div className="flex justify-between">
              <span>{t('subtotal')}</span>
              <span className="font-mono text-text-strong tabular-nums">{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>{t('deliveryFee')}</span>
              <span className="font-mono text-text-strong tabular-nums">{formatCurrency(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-text-strong pt-2.5 border-t border-surface-border font-display uppercase tracking-wide">
              <span>{t('total')}</span>
              <span className="font-mono text-2xl font-black text-brand-primary tabular-nums">{formatCurrency(order.total)}</span>
            </div>
          </div>

          {order.paymentMethod === PaymentMethod.Cash && order.cashAmountPaid && (
            <div className="mt-4 p-4 bg-surface-canvas border border-surface-border rounded-2xl text-sm text-text-base">
              {t('cashSummary', {
                paid: formatCurrency(order.cashAmountPaid),
                change: formatCurrency(order.changeDue ?? 0),
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

