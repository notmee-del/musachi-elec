"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { getNotifications, markNotificationRead } from "@/lib/supabase";
import type { NotificationRecord } from "@/types/database";

export function useRealtimeNotifications(userEmail?: string) {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifs = useCallback(async () => {
    if (!userEmail) return;
    setLoading(true);
    const data = await getNotifications(userEmail);
    setNotifications(data);
    setLoading(false);
  }, [userEmail]);

  const markAsRead = async (id: string) => {
    const success = await markNotificationRead(id);
    if (success) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    }
  };

  useEffect(() => {
    if (!userEmail) return;
    fetchNotifs();

    const channel = supabase
      .channel(`realtime-notifications-${userEmail}`)
      .on(
        "postgres_changes",
        { 
          event: "INSERT", 
          schema: "public", 
          table: "notifications",
          filter: `user_email=eq.${userEmail}`
        },
        (payload) => {
          if (payload.new) {
            setNotifications(prev => [payload.new as NotificationRecord, ...prev]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotifs, userEmail]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return { notifications, unreadCount, loading, markAsRead, refreshNotifications: fetchNotifs };
}
