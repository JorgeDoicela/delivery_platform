"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import { dineInApi } from "../api/dineInApi";
import { useAuthStore } from "@/features/auth";
import { getApiBaseUrl } from "@/shared/lib/api-client";

export function useBranchTables(branchId: number | null | undefined) {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);

  const query = useQuery({
    queryKey: ["branch-tables", branchId],
    queryFn: () => dineInApi.getBranchTables(branchId!),
    enabled: Boolean(branchId && branchId > 0),
    refetchInterval: 20000,
  });

  useEffect(() => {
    if (!branchId || branchId <= 0 || !accessToken) return;

    const wsBase =
      process.env.NEXT_PUBLIC_WS_URL?.replace(/\/$/, "") ||
      `${getApiBaseUrl()}/hubs`;

    const connection = new HubConnectionBuilder()
      .withUrl(`${wsBase}/kitchen`, {
        accessTokenFactory: () => useAuthStore.getState().accessToken || "",
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    let disposed = false;

    const invalidateTables = () => {
      queryClient.invalidateQueries({ queryKey: ["branch-tables", branchId] });
      queryClient.invalidateQueries({ queryKey: ["table-order-detail"] });
    };

    connection.on("BranchTablesUpdated", invalidateTables);
    connection.on("OrderStatusChanged", invalidateTables);

    connection
      .start()
      .then(() => {
        if (!disposed) {
          return connection.invoke("JoinBranchKitchen", branchId);
        }
      })
      .catch(() => {
        // Fallback silencioso a refetchInterval cuando SignalR no está disponible
      });

    return () => {
      disposed = true;
      connection.off("BranchTablesUpdated", invalidateTables);
      connection.off("OrderStatusChanged", invalidateTables);
      connection.stop().catch(() => {});
    };
  }, [branchId, accessToken, queryClient]);

  return query;
}
