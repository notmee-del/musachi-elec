"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { getActivityLogs } from "@/lib/supabase";
import type { ActivityLogRecord } from "@/types/database";

export function useRealtimeActivity() {
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActivity = useCallback(async () => {
    setLoading(true);
    const data = await getActivityLogs();
    setActivityLogs(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchActivity();

    const channel = supabase
      .channel("realtime-activity-feed")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "activity_logs" },
        (payload) => {
          if (payload.new) {
            setActivityLogs(prev => [payload.new as ActivityLogRecord, ...prev]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchActivity]);

  return { activityLogs, loading, refreshActivity: fetchActivity };
}
