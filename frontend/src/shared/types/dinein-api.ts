import type { OrderStatus, PaymentMethod } from "./api";

export type DiningTableLiveStatus = "Available" | "Occupied" | "BillingRequested";

export interface DiningTableLiveDto {
  id: number;
  branchId: number;
  name: string;
  zone: string;
  capacity: number;
  displayOrder: number;
  isActive: boolean;
  tableStatus: DiningTableLiveStatus;
  activeOrderId?: string | null;
  activeOrderNumber?: number | null;
  guestCount?: number | null;
  openedAt?: string | null;
  openedByName?: string | null;
  billingRequestedAt?: string | null;
  total: number;
  paidAmount: number;
  balanceDue: number;
  activeItemsCount: number;
  latestRoundNumber: number;
}

export interface GetBranchTablesResponse {
  branchId: number;
  branchName: string;
  effectiveEnableDineIn: boolean;
  tables: DiningTableLiveDto[];
}

export interface UpsertDiningTableRequest {
  name: string;
  zone: string;
  capacity: number;
  displayOrder: number;
  isActive: boolean;
}

export interface UpsertDiningTableResponse {
  id: number;
  branchId: number;
  name: string;
  zone: string;
  capacity: number;
  displayOrder: number;
  isActive: boolean;
}

export interface OpenTableOrderRequest {
  guestCount: number;
  customerName?: string | null;
}

export interface OpenTableOrderResponse {
  orderId: string;
  orderNumber: number;
  tableId: number;
  tableName: string;
  branchId: number;
  guestCount: number;
  openedAt: string;
}

export interface AddTableRoundItemRequest {
  productId: number;
  quantity: number;
  selectedModifierOptionIds?: number[];
  guestLabel?: string | null;
  notes?: string | null;
}

export interface AddTableRoundRequest {
  items: AddTableRoundItemRequest[];
}

export interface AddTableRoundResponse {
  orderId: string;
  orderNumber: number;
  roundNumber: number;
  addedItemsCount: number;
  roundTotal: number;
  orderTotal: number;
  balanceDue: number;
}

export interface TableOrderItemModifierDto {
  name: string;
  price: number;
}

export interface TableOrderItemDto {
  itemId: string;
  productId: number;
  productName: string;
  quantity: number;
  paidQuantity: number;
  remainingQuantity: number;
  unitPrice: number;
  lineTotal: number;
  roundNumber: number;
  guestLabel?: string | null;
  notes?: string | null;
  kitchenStatus: OrderStatus;
  sentToKitchenAt?: string | null;
  modifiers: TableOrderItemModifierDto[];
}

export interface TableOrderPaymentDto {
  paymentId: string;
  paymentMethod: PaymentMethod;
  amount: number;
  cashReceived?: number | null;
  changeDue?: number | null;
  payerLabel?: string | null;
  paidItemsSummary?: string | null;
  processedByName?: string | null;
  createdAt: string;
}

export interface TableOrderDetailResponse {
  orderId: string;
  orderNumber: number;
  branchId: number;
  branchName: string;
  tableId?: number | null;
  tableName: string;
  tableZone: string;
  guestCount: number;
  customerName: string;
  identificationType: string;
  identificationNumber: string;
  status: OrderStatus;
  openedAt: string;
  openedByName?: string | null;
  billingRequestedAt?: string | null;
  closedAt?: string | null;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  paidAmount: number;
  balanceDue: number;
  items: TableOrderItemDto[];
  payments: TableOrderPaymentDto[];
}

export interface ManageTableOrderResponse {
  orderId: string;
  tableId?: number | null;
  tableName: string;
  billingRequestedAt?: string | null;
  total: number;
  balanceDue: number;
}

export interface SettlePaidItemAllocation {
  orderItemId: string;
  quantity: number;
}

export interface SettlePaymentLineRequest {
  paymentMethod: PaymentMethod;
  amount: number;
  cashReceived?: number | null;
  payerLabel?: string | null;
  paidItems?: SettlePaidItemAllocation[] | null;
}

export interface SettleTableOrderRequest {
  payments: SettlePaymentLineRequest[];
  customerName?: string | null;
  identificationType?: string | null;
  identificationNumber?: string | null;
  closeEvenIfZero?: boolean;
}

export interface SettleTableOrderResponse {
  orderId: string;
  orderNumber: number;
  total: number;
  paidAmount: number;
  balanceDue: number;
  isClosed: boolean;
  totalChangeDue: number;
}
