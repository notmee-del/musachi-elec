export type OrderStatus = "pending" | "accepted" | "on_hold" | "completed" | "rejected";
export type OrderPriority = "low" | "medium" | "high" | "urgent";

export interface UserRecord {
  id?: string;
  auth0_id: string;
  email: string;
  full_name?: string;
  avatar?: string;
  role?: "user" | "admin";
  created_at?: string;
  updated_at?: string;
}

export interface OrderRecord {
  id: string;
  user_id?: string;
  order_number: string;
  quote_number?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  service: string;
  project_name?: string;
  description?: string;
  budget?: string;
  deadline?: string;
  priority?: OrderPriority;
  status: OrderStatus;
  attachments?: string[];
  assigned_to?: string;
  auth0_user_id?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id?: string;
  user_email: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  read: boolean;
  created_at: string;
}

export interface ActivityLogRecord {
  id: string;
  actor_id?: string;
  actor_email: string;
  action: string;
  target?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface DashboardStats {
  totalUsers: number;
  newUsersToday: number;
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  onHoldOrders: number;
  completedOrders: number;
  rejectedOrders: number;
  totalRevenue: number;
}
