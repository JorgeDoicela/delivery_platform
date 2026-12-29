import type {
  AddTableRoundRequest,
  AddTableRoundResponse,
  GetBranchTablesResponse,
  ManageTableOrderResponse,
  OpenTableOrderRequest,
  OpenTableOrderResponse,
  SettleTableOrderRequest,
  SettleTableOrderResponse,
  TableOrderDetailResponse,
  UpsertDiningTableRequest,
  UpsertDiningTableResponse,
} from "@/shared/types/dinein-api";
import { getApiBaseUrl } from "@/shared/lib/api-client";
import { getApiClientLocale, getApiClientTenantSlug } from "@/shared/lib/tenant-context";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

async function dineInFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().accessToken;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept-Language": getApiClientLocale(),
  };
  const slug = getApiClientTenantSlug();
  if (slug) headers["X-Tenant-Slug"] = slug;
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...headers,
      ...(init.headers as Record<string, string> | undefined),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      message = body.detail || body.message || body.title || message;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const dineInApi = {
  getBranchTables(branchId: number, includeInactive = false): Promise<GetBranchTablesResponse> {
    const qs = includeInactive ? "?includeInactive=true" : "";
    return dineInFetch<GetBranchTablesResponse>(`/api/branches/${branchId}/tables${qs}`, {
      method: "GET",
    });
  },

  createTable(branchId: number, data: UpsertDiningTableRequest): Promise<UpsertDiningTableResponse> {
    return dineInFetch<UpsertDiningTableResponse>(`/api/branches/${branchId}/tables`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updateTable(
    branchId: number,
    tableId: number,
    data: UpsertDiningTableRequest
  ): Promise<UpsertDiningTableResponse> {
    return dineInFetch<UpsertDiningTableResponse>(`/api/branches/${branchId}/tables/${tableId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  deleteTable(branchId: number, tableId: number): Promise<void> {
    return dineInFetch<void>(`/api/branches/${branchId}/tables/${tableId}`, {
      method: "DELETE",
    });
  },

  openTable(tableId: number, data: OpenTableOrderRequest): Promise<OpenTableOrderResponse> {
    return dineInFetch<OpenTableOrderResponse>(`/api/dine-in/tables/${tableId}/open`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  addRound(orderId: string, data: AddTableRoundRequest): Promise<AddTableRoundResponse> {
    return dineInFetch<AddTableRoundResponse>(`/api/dine-in/orders/${orderId}/rounds`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  getOrderDetail(orderId: string): Promise<TableOrderDetailResponse> {
    return dineInFetch<TableOrderDetailResponse>(`/api/dine-in/orders/${orderId}`, {
      method: "GET",
    });
  },

  requestBill(orderId: string): Promise<ManageTableOrderResponse> {
    return dineInFetch<ManageTableOrderResponse>(`/api/dine-in/orders/${orderId}/request-bill`, {
      method: "POST",
    });
  },

  transferTable(orderId: string, targetTableId: number): Promise<ManageTableOrderResponse> {
    return dineInFetch<ManageTableOrderResponse>(`/api/dine-in/orders/${orderId}/transfer`, {
      method: "POST",
      body: JSON.stringify({ targetTableId }),
    });
  },

  cancelItem(orderId: string, itemId: string): Promise<ManageTableOrderResponse> {
    return dineInFetch<ManageTableOrderResponse>(
      `/api/dine-in/orders/${orderId}/items/${itemId}/cancel`,
      { method: "POST" }
    );
  },

  settleOrder(orderId: string, data: SettleTableOrderRequest): Promise<SettleTableOrderResponse> {
    return dineInFetch<SettleTableOrderResponse>(`/api/dine-in/orders/${orderId}/settle`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
};
