"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { getOrders, getUserOrders } from "@/lib/supabase";
import type { OrderRecord } from "@/types/database";

export function useRealtimeOrders(userEmail?: string, auth0UserId?: string) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    let data: OrderRecord[] = [];
    if (userEmail) {
      data = await getUserOrders(userEmail, auth0UserId);
    } else {
      data = await getOrders();
    }
    setOrders(data);
    setLoading(false);
  }, [userEmail, auth0UserId]);

  useEffect(() => {
    fetchOrders();

    // Subscribe to real-time changes on the orders table
    const channel = supabase
      .channel(`realtime-orders-${userEmail || 'all'}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          console.log("Realtime order change detected:", payload);
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchOrders, userEmail]);

  return { orders, loading, refreshOrders: fetchOrders };
}
