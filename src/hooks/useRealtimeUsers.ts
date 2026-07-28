"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { getSupabaseUsers } from "@/lib/supabase";
import type { UserRecord } from "@/types/database";

export function useRealtimeUsers() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const data = await getSupabaseUsers();
    setUsers(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchUsers();

    // Subscribe to real-time changes on the users table
    const channel = supabase
      .channel("realtime-users")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "users" },
        () => {
          fetchUsers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchUsers]);

  return { users, loading, refreshUsers: fetchUsers };
}
