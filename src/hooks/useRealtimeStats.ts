"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { getAdminStats } from "@/lib/supabase";
import type { DashboardStats } from "@/types/database";

export function useRealtimeStats() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    newUsersToday: 0,
    totalOrders: 0,
    pendingOrders: 0,
    acceptedOrders: 0,
    onHoldOrders: 0,
    completedOrders: 0,
    rejectedOrders: 0,
    totalRevenue: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    const data = await getAdminStats();
    setStats(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchStats();

    // Subscribe to both orders and users changes to keep stats 100% accurate in real time
    const channel = supabase
      .channel("realtime-dashboard-stats")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => fetchStats()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "users" },
        () => fetchStats()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchStats]);

  return { stats, loading, refreshStats: fetchStats };
}
