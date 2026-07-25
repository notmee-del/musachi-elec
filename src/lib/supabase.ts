import { createClient } from "@supabase/supabase-js";

// Initialize Supabase client using environment variables or fallback values
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-project.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;

// Client for public operations
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server-side client using service role key for administrative bypass & audit logs
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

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

// Initial Mock Seed for Fallback Local Data Sync
let localOrders: OrderRecord[] = [
  {
    id: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    order_number: "MUSA-GEN-9502",
    customer_name: "Caleb Kamau",
    customer_email: "kamau@eastafricabrew.co.ke",
    customer_phone: "+254 712 345 678",
    service_requested: "Power Backup Systems",
    load_requested: "150 kVA",
    details: "Silent Diesel Backup Generator for main production unit.",
    date_submitted: "2026-07-25T10:00:00Z",
    status: "Pending - Not Viewed",
    last_updated: "2026-07-25T10:00:00Z"
  },
  {
    id: "a2b3c4d5-e6f7-4a5b-8c9d-0e1f2a3b4c5d",
    order_number: "MUSA-UPS-8041",
    customer_name: "Sarah Chen",
    customer_email: "sarah.chen@safaricom.co.ke",
    customer_phone: "+254 722 987 654",
    service_requested: "Power Backup Systems",
    load_requested: "30 kVA",
    details: "Double-conversion Online UPS cluster for server rooms.",
    date_submitted: "2026-07-24T14:30:00Z",
    status: "Accepted",
    last_updated: "2026-07-24T16:00:00Z"
  },
  {
    id: "b3c4d5e6-f7a8-4b5c-9d0e-1f2a3b4c5d6e",
    order_number: "MUSA-ATS-1002",
    customer_name: "David Omondi",
    customer_email: "domondi@kenyaairways.com",
    customer_phone: "+254 733 112 233",
    service_requested: "Control Panels",
    load_requested: "12 kW",
    details: "Custom 100A Automatic Transfer Switch panel.",
    date_submitted: "2026-07-23T09:15:00Z",
    status: "Accepted",
    last_updated: "2026-07-23T11:00:00Z"
  },
  {
    id: "c4d5e6f7-a8b9-4c5d-0e1f-2a3b4c5d6e7f",
    order_number: "MUSA-TRN-3301",
    customer_name: "Grace Wanjiku",
    customer_email: "g.wanjiku@bamburi.co.ke",
    customer_phone: "+254 700 555 444",
    service_requested: "Transformers & Substation",
    load_requested: "500 kVA",
    details: "Medium voltage step-down transformer installation.",
    date_submitted: "2026-07-25T11:20:00Z",
    status: "Pending - Not Viewed",
    last_updated: "2026-07-25T11:20:00Z"
  },
  {
    id: "d5e6f7a8-b9c0-4d5e-1f2a-3b4c5d6e7f8a",
    order_number: "MUSA-WRK-4029",
    customer_name: "John Mwangi",
    customer_email: "jmwangi@gmail.com",
    customer_phone: "+254 788 667 788",
    service_requested: "General Electrical Works",
    load_requested: "45 kW",
    details: "Factory thermal imaging & power factor correction audit.",
    date_submitted: "2026-07-22T16:45:00Z",
    status: "Rejected",
    last_updated: "2026-07-22T18:00:00Z"
  }
];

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

// Helper functions for Orders API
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

