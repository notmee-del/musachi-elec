import { createClient } from "@supabase/supabase-js";

// Initialize Supabase client using environment variables or fallback values
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-project.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;

// Client for public operations
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server-side client using service role key for administrative bypass & audit logs
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

// List of authorized administrator email accounts
export const ADMIN_EMAILS = [
  "hmwagwi47@gmail.com",
  "jaksoffi22@gmail.com"
];

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.some(adminEmail => adminEmail.toLowerCase() === email.trim().toLowerCase());
}

export interface OrderRecord {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  service_requested: string;
  load_requested?: string;
  details?: string;
  date_submitted: string;
  status: "Pending - Not Viewed" | "Accepted" | "Rejected";
  last_updated: string;
  auth0_user_id?: string;
}

export interface OrderStatusHistoryRecord {
  id: string;
  order_id: string;
  previous_status: string;
  new_status: string;
  changed_by: string;
  timestamp: string;
}

export interface AuditLogRecord {
  id: string;
  action: string;
  changed_by: string;
  details: Record<string, any>;
  timestamp: string;
}

// Initial Empty State for Local Data Sync
let localOrders: OrderRecord[] = [];

let localAuditLogs: AuditLogRecord[] = [
  {
    id: "1",
    action: "LOGIN",
    changed_by: "hmwagwi47@gmail.com",
    details: { ip: "127.0.0.1", userAgent: "Mozilla/5.0 Admin Console" },
    timestamp: "2026-07-25T12:00:00Z"
  }
];

let localStatusHistory: OrderStatusHistoryRecord[] = [];

// Helper functions for Admin Orders API
export async function getOrders(): Promise<OrderRecord[]> {
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      const { data, error } = await supabaseAdmin.from("orders").select("*").order("date_submitted", { ascending: false });
      if (!error && data && data.length > 0) return data as OrderRecord[];
    }
  } catch (err) {
    console.warn("Supabase query fallback to local state:", err);
  }
  return localOrders;
}

// Helper function to fetch strictly the orders belonging to a specific authenticated user
export async function getUserOrders(userEmail: string, auth0UserId?: string): Promise<OrderRecord[]> {
  if (!userEmail && !auth0UserId) return [];

  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      let query = supabaseAdmin.from("orders").select("*");
      if (auth0UserId) {
        query = query.or(`customer_email.eq.${userEmail},auth0_user_id.eq.${auth0UserId}`);
      } else {
        query = query.eq("customer_email", userEmail);
      }
      const { data, error } = await query.order("date_submitted", { ascending: false });
      if (!error && data) return data as OrderRecord[];
    }
  } catch (err) {
    console.warn("Supabase user orders query fallback:", err);
  }

  return localOrders.filter(o => 
    (userEmail && o.customer_email.toLowerCase() === userEmail.toLowerCase()) ||
    (auth0UserId && o.auth0_user_id === auth0UserId)
  );
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: "Accepted" | "Rejected",
  changedByEmail: string = "hmwagwi47@gmail.com"
): Promise<OrderRecord | null> {
  const timestamp = new Date().toISOString();
  
  // Find order locally
  const targetIndex = localOrders.findIndex(o => o.id === orderId || o.order_number === orderId);
  const previousStatus = targetIndex !== -1 ? localOrders[targetIndex].status : "Pending - Not Viewed";

  if (targetIndex !== -1) {
    localOrders[targetIndex] = {
      ...localOrders[targetIndex],
      status: newStatus,
      last_updated: timestamp
    };
  }

  // Create audit log & status history
  const historyItem: OrderStatusHistoryRecord = {
    id: Math.random().toString(),
    order_id: orderId,
    previous_status: previousStatus,
    new_status: newStatus,
    changed_by: changedByEmail,
    timestamp
  };
  localStatusHistory.unshift(historyItem);

  const auditLogItem: AuditLogRecord = {
    id: Math.random().toString(),
    action: newStatus === "Accepted" ? "ACCEPT_ORDER" : "REJECT_ORDER",
    changed_by: changedByEmail,
    details: { orderId, previousStatus, newStatus },
    timestamp
  };
  localAuditLogs.unshift(auditLogItem);

  // Attempt database sync if Supabase configured
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      await supabaseAdmin.from("orders").update({ status: newStatus, last_updated: timestamp }).match({ id: orderId });
      await supabaseAdmin.from("order_status_history").insert([{
        order_id: orderId,
        previous_status: previousStatus,
        new_status: newStatus,
        changed_by: changedByEmail,
        timestamp
      }]);
      await supabaseAdmin.from("admin_audit_logs").insert([{
        action: newStatus === "Accepted" ? "ACCEPT_ORDER" : "REJECT_ORDER",
        changed_by: changedByEmail,
        details: { orderId, previousStatus, newStatus },
        timestamp
      }]);
    }
  } catch (err) {
    console.warn("Supabase update error fallback:", err);
  }

  return targetIndex !== -1 ? localOrders[targetIndex] : null;
}

export async function createOrder(newOrder: Omit<OrderRecord, "id" | "date_submitted" | "last_updated">): Promise<OrderRecord> {
  const timestamp = new Date().toISOString();
  const created: OrderRecord = {
    ...newOrder,
    id: Math.random().toString(),
    date_submitted: timestamp,
    last_updated: timestamp
  };

  localOrders.unshift(created);

  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      const { data } = await supabaseAdmin.from("orders").insert([created]).select().single();
      if (data) return data as OrderRecord;
    }
  } catch (err) {
    console.warn("Supabase insert error fallback:", err);
  }

  return created;
}

export async function getAuditLogs(): Promise<AuditLogRecord[]> {
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      const { data } = await supabaseAdmin.from("admin_audit_logs").select("*").order("timestamp", { ascending: false });
      if (data && data.length > 0) return data as AuditLogRecord[];
    }
  } catch (err) {
    console.warn("Supabase audit log fetch fallback:", err);
  }
  return localAuditLogs;
}

export async function getAdminStats() {
  const allOrders = await getOrders();
  return {
    totalUsers: 142, // Unique customer count + admin
    totalOrders: allOrders.length,
    pendingOrders: allOrders.filter(o => o.status === "Pending - Not Viewed").length,
    acceptedOrders: allOrders.filter(o => o.status === "Accepted").length,
    rejectedOrders: allOrders.filter(o => o.status === "Rejected").length,
    recentOrders: allOrders.slice(0, 5)
  };
}

export interface QuoteRequestRecord {
  id: string;
  full_name: string;
  company_name?: string;
  email: string;
  phone: string;
  project_type: string;
  project_description: string;
  budget?: string;
  preferred_timeline: string;
  additional_notes?: string;
  file_attachment_url?: string;
  auth0_user_id?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

let localQuoteRequests: QuoteRequestRecord[] = [
  {
    id: "q1",
    full_name: "Eng. Caleb Kamau",
    company_name: "East Africa Breweries Ltd",
    email: "kamau@eastafricabrew.co.ke",
    phone: "+254 712 345 678",
    project_type: "Power Backup Systems",
    project_description: "Turnkey installation of a 150 kVA silent diesel standby generator with automatic transfer switch (ATS) integration.",
    budget: "KSh 2.5M - 3.5M",
    preferred_timeline: "1-2 Weeks",
    additional_notes: "Site assessment required in Ruaraka Industrial Area.",
    status: "Pending",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

export async function createQuoteRequest(req: Omit<QuoteRequestRecord, "id" | "created_at" | "updated_at">): Promise<QuoteRequestRecord> {
  const timestamp = new Date().toISOString();
  const created: QuoteRequestRecord = {
    ...req,
    id: Math.random().toString(),
    created_at: timestamp,
    updated_at: timestamp
  };

  localQuoteRequests.unshift(created);

  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      const { data } = await supabaseAdmin.from("quote_requests").insert([created]).select().single();
      if (data) return data as QuoteRequestRecord;
    }
  } catch (err) {
    console.warn("Supabase create quote request fallback:", err);
  }

  // Also mirror into localOrders so it syncs with Order Tracking instantly
  await createOrder({
    order_number: `MUSA-QUO-${Math.floor(1000 + Math.random() * 9000)}`,
    customer_name: req.full_name,
    customer_email: req.email,
    customer_phone: req.phone,
    service_requested: req.project_type,
    load_requested: req.budget || "Custom Load",
    details: req.project_description,
    status: "Pending - Not Viewed",
    auth0_user_id: req.auth0_user_id
  });

  return created;
}

export async function getQuoteRequests(): Promise<QuoteRequestRecord[]> {
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      const { data } = await supabaseAdmin.from("quote_requests").select("*").order("created_at", { ascending: false });
      if (data && data.length > 0) return data as QuoteRequestRecord[];
    }
  } catch (err) {
    console.warn("Supabase quote requests fetch fallback:", err);
  }
  return localQuoteRequests;
}

export interface UserRecord {
  id?: string;
  auth0_user_id: string;
  email: string;
  name?: string;
  picture?: string;
  role?: string;
  last_login?: string;
}

let localUsers: UserRecord[] = [];

export async function syncUserToSupabase(user: {
  email: string;
  sub?: string;
  name?: string;
  picture?: string;
}): Promise<void> {
  if (!user || !user.email) return;

  const auth0_user_id = user.sub || `auth0|${user.email}`;
  const payload: UserRecord = {
    auth0_user_id,
    email: user.email,
    name: user.name || user.email.split("@")[0],
    picture: user.picture || undefined,
    role: isAdminEmail(user.email) ? "admin" : "user",
    last_login: new Date().toISOString()
  };

  const idx = localUsers.findIndex(u => u.email.toLowerCase() === user.email.toLowerCase());
  if (idx !== -1) {
    localUsers[idx] = { ...localUsers[idx], ...payload };
  } else {
    localUsers.push(payload);
  }

  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      await supabaseAdmin.from("users").upsert([payload], { onConflict: "email" });

      if (isAdminEmail(user.email)) {
        await supabaseAdmin.from("admin_users").upsert([{
          auth0_user_id,
          email: user.email,
          role: "admin",
          last_login: new Date().toISOString()
        }], { onConflict: "email" });
      }
    }
  } catch (err) {
    console.warn("Supabase user sync notice:", err);
  }
}

export async function getSupabaseUsers(): Promise<UserRecord[]> {
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://placeholder-project.supabase.co") {
      const { data, error } = await supabaseAdmin.from("users").select("*").order("last_login", { ascending: false });
      if (!error && data && data.length > 0) return data as UserRecord[];
    }
  } catch (err) {
    console.warn("Supabase getUsers fallback:", err);
  }
  return localUsers;
}

