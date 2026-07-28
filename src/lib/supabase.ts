import { supabase } from "./supabase/client";
import { supabaseAdmin } from "./supabase/admin";
import type { 
  UserRecord, 
  OrderRecord, 
  OrderStatus, 
  NotificationRecord, 
  ActivityLogRecord, 
  DashboardStats 
} from "@/types/database";

export type { UserRecord, OrderRecord, OrderStatus, NotificationRecord, ActivityLogRecord, DashboardStats };
export { supabase, supabaseAdmin };

// List of authorized administrator email accounts
export const ADMIN_EMAILS = [
  "hmwagwi47@gmail.com",
  "jaksoffi22@gmail.com"
];

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.some(adminEmail => adminEmail.toLowerCase() === email.trim().toLowerCase());
}

// ---------------------------------------------------------------------------
// ORDERS API
// ---------------------------------------------------------------------------

export async function getOrders(): Promise<OrderRecord[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      return data as OrderRecord[];
    }
  } catch (err) {
    console.error("Failed to fetch orders from Supabase:", err);
  }
  return [];
}

export async function getUserOrders(userEmail: string, auth0UserId?: string): Promise<OrderRecord[]> {
  if (!userEmail && !auth0UserId) return [];

  try {
    let query = supabaseAdmin.from("orders").select("*");
    if (auth0UserId) {
      query = query.or(`customer_email.eq.${userEmail},auth0_user_id.eq.${auth0UserId}`);
    } else {
      query = query.eq("customer_email", userEmail);
    }
    const { data, error } = await query.order("created_at", { ascending: false });
    if (!error && data) {
      return data as OrderRecord[];
    }
  } catch (err) {
    console.error("Failed to fetch user orders from Supabase:", err);
  }
  return [];
}

export async function createOrder(order: Partial<OrderRecord>): Promise<OrderRecord | null> {
  const timestamp = new Date().toISOString();
  const orderNumber = order.order_number || `MUSA-ORD-${Math.floor(1000 + Math.random() * 9000)}`;

  const payload = {
    order_number: orderNumber,
    quote_number: order.quote_number || undefined,
    customer_name: order.customer_name || "Valued Customer",
    customer_email: order.customer_email || "customer@musachi.co.ke",
    customer_phone: order.customer_phone || "+254 700 000 000",
    service: order.service || "General Electrical Works",
    project_name: order.project_name || order.service || "Engineering Specification",
    description: order.description || "Order request submitted",
    budget: order.budget || "Custom Load",
    deadline: order.deadline || "1-2 Weeks",
    priority: order.priority || "medium",
    status: order.status || "pending",
    attachments: order.attachments || [],
    assigned_to: order.assigned_to || undefined,
    auth0_user_id: order.auth0_user_id || undefined,
    created_at: timestamp,
    updated_at: timestamp
  };

  try {
    const { data, error } = await supabaseAdmin.from("orders").insert([payload]).select().single();
    if (!error && data) {
      // Log activity feed
      await logActivity(payload.customer_email, "ORDER_CREATED", orderNumber, { service: payload.service });
      return data as OrderRecord;
    }
  } catch (err) {
    console.error("Failed to create order in Supabase:", err);
  }
  return null;
}

export async function updateOrderStatus(
  orderId: string, 
  newStatus: OrderStatus, 
  changedByEmail: string = "hmwagwi47@gmail.com",
  assignedTo?: string
): Promise<OrderRecord | null> {
  const timestamp = new Date().toISOString();
  const updatePayload: Record<string, unknown> = {
    status: newStatus,
    updated_at: timestamp
  };
  if (assignedTo !== undefined) {
    updatePayload.assigned_to = assignedTo;
  }

  try {
    // 1. Fetch current order to obtain customer info
    const { data: currentOrder } = await supabaseAdmin
      .from("orders")
      .select("*")
      .or(`id.eq.${orderId},order_number.eq.${orderId}`)
      .single();

    const { data, error } = await supabaseAdmin
      .from("orders")
      .update(updatePayload)
      .or(`id.eq.${orderId},order_number.eq.${orderId}`)
      .select()
      .single();

    if (!error && data) {
      const orderNumber = data.order_number || orderId;
      const targetEmail = data.customer_email || currentOrder?.customer_email;

      // 2. Log Activity
      await logActivity(changedByEmail, `ORDER_STATUS_${newStatus.toUpperCase()}`, orderNumber, { newStatus, previousStatus: currentOrder?.status });

      // 3. Create Notification for Customer
      if (targetEmail) {
        let title = `Order Status Updated: ${newStatus.toUpperCase()}`;
        let message = `Your specification order ${orderNumber} status has been updated to ${newStatus}.`;
        if (newStatus === "accepted") message = `Your order ${orderNumber} has been accepted and approved by engineering.`;
        if (newStatus === "rejected") message = `Your order request ${orderNumber} could not be processed at this time.`;
        if (newStatus === "completed") message = `Your order ${orderNumber} has been marked completed!`;
        if (newStatus === "on_hold") message = `Your order ${orderNumber} is currently on hold pending verification.`;

        await createNotification({
          user_email: targetEmail,
          title,
          message,
          type: newStatus === "accepted" || newStatus === "completed" ? "success" : newStatus === "rejected" ? "error" : "info"
        });
      }

      return data as OrderRecord;
    }
  } catch (err) {
    console.error("Failed to update order status in Supabase:", err);
  }
  return null;
}

export async function deleteOrder(orderId: string, adminEmail: string = "hmwagwi47@gmail.com"): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin.from("orders").delete().or(`id.eq.${orderId},order_number.eq.${orderId}`);
    if (!error) {
      await logActivity(adminEmail, "ORDER_DELETED", orderId, {});
      return true;
    }
  } catch (err) {
    console.error("Failed to delete order from Supabase:", err);
  }
  return false;
}

// ---------------------------------------------------------------------------
// USERS API
// ---------------------------------------------------------------------------

export async function syncUserToSupabase(user: {
  email: string;
  sub?: string;
  name?: string;
  picture?: string;
}): Promise<void> {
  if (!user || !user.email) return;

  const auth0_id = user.sub || `auth0|${user.email}`;
  const role = isAdminEmail(user.email) ? "admin" : "user";
  const payload: UserRecord = {
    auth0_id,
    email: user.email,
    full_name: user.name || user.email.split("@")[0],
    avatar: user.picture || undefined,
    role,
    updated_at: new Date().toISOString()
  };

  try {
    await supabaseAdmin.from("users").upsert([payload], { onConflict: "email" });

    if (isAdminEmail(user.email)) {
      await supabaseAdmin.from("admin_users").upsert([{
        auth0_user_id: auth0_id,
        email: user.email,
        role: "admin",
        last_login: new Date().toISOString()
      }], { onConflict: "email" });
    }
  } catch (err) {
    console.error("Supabase user sync error:", err);
  }
}

export async function getSupabaseUsers(): Promise<UserRecord[]> {
  try {
    const { data, error } = await supabaseAdmin.from("users").select("*").order("created_at", { ascending: false });
    if (!error && data) {
      return data as UserRecord[];
    }
  } catch (err) {
    console.error("Failed to fetch users from Supabase:", err);
  }
  return [];
}

// ---------------------------------------------------------------------------
// NOTIFICATIONS API
// ---------------------------------------------------------------------------

export async function getNotifications(userEmail: string): Promise<NotificationRecord[]> {
  if (!userEmail) return [];
  try {
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .eq("user_email", userEmail)
      .order("created_at", { ascending: false });

    if (!error && data) return data as NotificationRecord[];
  } catch (err) {
    console.error("Failed to fetch notifications from Supabase:", err);
  }
  return [];
}

export async function createNotification(notif: Partial<NotificationRecord>): Promise<NotificationRecord | null> {
  if (!notif.user_email || !notif.title || !notif.message) return null;
  const payload = {
    user_email: notif.user_email,
    title: notif.title,
    message: notif.message,
    type: notif.type || "info",
    read: false,
    created_at: new Date().toISOString()
  };

  try {
    const { data, error } = await supabaseAdmin.from("notifications").insert([payload]).select().single();
    if (!error && data) return data as NotificationRecord;
  } catch (err) {
    console.error("Failed to create notification in Supabase:", err);
  }
  return null;
}

export async function markNotificationRead(id: string): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin.from("notifications").update({ read: true }).eq("id", id);
    return !error;
  } catch (err) {
    console.error("Failed to mark notification read in Supabase:", err);
  }
  return false;
}

// ---------------------------------------------------------------------------
// ACTIVITY LOGS API
// ---------------------------------------------------------------------------

export async function getActivityLogs(): Promise<ActivityLogRecord[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error && data) return data as ActivityLogRecord[];
  } catch (err) {
    console.error("Failed to fetch activity logs from Supabase:", err);
  }
  return [];
}

export async function logActivity(
  actorEmail: string,
  action: string,
  target?: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  const payload = {
    actor_email: actorEmail || "system",
    action,
    target: target || undefined,
    metadata: metadata || {},
    created_at: new Date().toISOString()
  };

  try {
    await supabaseAdmin.from("activity_logs").insert([payload]);
  } catch (err) {
    console.error("Failed to log activity to Supabase:", err);
  }
}

// ---------------------------------------------------------------------------
// DASHBOARD STATS API
// ---------------------------------------------------------------------------

export async function getAdminStats(): Promise<DashboardStats> {
  let stats: DashboardStats = {
    totalUsers: 0,
    newUsersToday: 0,
    totalOrders: 0,
    pendingOrders: 0,
    acceptedOrders: 0,
    onHoldOrders: 0,
    completedOrders: 0,
    rejectedOrders: 0,
    totalRevenue: 0
  };

  try {
    // 1. Fetch Users stats
    const { data: usersData } = await supabaseAdmin.from("users").select("created_at");
    if (usersData) {
      stats.totalUsers = usersData.length;
      const todayStr = new Date().toISOString().split("T")[0];
      stats.newUsersToday = usersData.filter(u => u.created_at && u.created_at.startsWith(todayStr)).length;
    }

    // 2. Fetch Orders stats
    const { data: ordersData } = await supabaseAdmin.from("orders").select("status, budget");
    if (ordersData) {
      stats.totalOrders = ordersData.length;
      ordersData.forEach(o => {
        const s = (o.status || "").toLowerCase();
        if (s === "pending" || s === "pending - not viewed") stats.pendingOrders++;
        else if (s === "accepted") stats.acceptedOrders++;
        else if (s === "on_hold" || s === "on hold") stats.onHoldOrders++;
        else if (s === "completed") stats.completedOrders++;
        else if (s === "rejected") stats.rejectedOrders++;
      });
    }
  } catch (err) {
    console.error("Failed to fetch admin stats from Supabase:", err);
  }

  return stats;
}

// Compatibility export for legacy calls
export async function getAuditLogs(): Promise<ActivityLogRecord[]> {
  return getActivityLogs();
}

export async function createQuoteRequest(req: {
  full_name: string;
  company_name?: string;
  email: string;
  phone: string;
  project_type: string;
  project_description: string;
  budget?: string;
  preferred_timeline?: string;
  additional_notes?: string;
  file_attachment_url?: string;
  auth0_user_id?: string;
  status?: string;
}): Promise<OrderRecord | null> {
  return createOrder({
    customer_name: req.full_name,
    customer_email: req.email,
    customer_phone: req.phone,
    service: req.project_type,
    description: req.project_description,
    budget: req.budget,
    deadline: req.preferred_timeline,
    attachments: req.file_attachment_url ? [req.file_attachment_url] : [],
    auth0_user_id: req.auth0_user_id,
    status: (req.status || "pending").toLowerCase() as OrderStatus
  });
}
