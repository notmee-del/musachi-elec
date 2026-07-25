import React from "react";
import Link from "next/link";
import { 
  Users, 
  ShoppingBag, 
  Clock, 
  CheckCircle, 
  XCircle, 
  ArrowUpRight, 
  ShieldCheck, 
  UserCheck, 
  FileText,
  Activity,
  ArrowRight
} from "lucide-react";
import { getAdminStats, getAuditLogs } from "@/lib/supabase";

export default async function AdminOverview() {
  const stats = await getAdminStats();
  const auditLogs = await getAuditLogs();

  const recentUsers = [
    { name: "Caleb Kamau", email: "kamau@eastafricabrew.co.ke", date: "2026-07-25", status: "Active" },
    { name: "Sarah Chen", email: "sarah.chen@safaricom.co.ke", date: "2026-07-24", status: "Active" },
    { name: "David Omondi", email: "domondi@kenyaairways.com", date: "2026-07-23", status: "Active" },
    { name: "Grace Wanjiku", email: "g.wanjiku@bamburi.co.ke", date: "2026-07-22", status: "Active" },
    { name: "John Mwangi", email: "jmwangi@gmail.com", date: "2026-07-21", status: "Active" },
  ];

  return (
    <div className="space-y-8 animate-[fadeIn_0.3s_ease-out]">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/60 pb-6">
        <div>
          <span className="text-[10px] font-bold tracking-[0.2em] text-brand-blue-glow uppercase">ADMINISTRATIVE OVERVIEW</span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">System Control & User Metrics</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Real-time analytics, order request counts, and Supabase security audit feeds for Musachi Electricity.
          </p>
        </div>

        <Link 
          href="/admin/orders"
          className="px-5 py-2.5 rounded-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-extrabold text-xs tracking-wider uppercase transition-all shadow-[0_0_20px_rgba(0,102,255,0.3)] flex items-center justify-center gap-2 cursor-pointer w-fit"
        >
          <span>Manage Orders</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* SUMMARY STATISTIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Card 1: Registered Users */}
        <div className="glass-panel p-5 rounded-xl border border-white/5 space-y-3 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Registered Users</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">{stats.totalUsers}</div>
            <p className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1 font-semibold">
              <ArrowUpRight className="w-3 h-3" /> +12% this month
            </p>
          </div>
        </div>

        {/* Card 2: Total Orders */}
        <div className="glass-panel p-5 rounded-xl border border-white/5 space-y-3 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Total Orders</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">{stats.totalOrders}</div>
            <p className="text-[10px] text-zinc-400 font-semibold mt-1">
              Active in Database
            </p>
          </div>
        </div>

        {/* Card 3: Pending Orders */}
        <div className="glass-panel p-5 rounded-xl border border-brand-amber/30 space-y-3 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-brand-amber uppercase tracking-wider">Pending Orders</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Clock className="w-4 h-4 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">{stats.pendingOrders}</div>
            <p className="text-[10px] text-amber-400 font-semibold mt-1">
              Requires Admin Action
            </p>
          </div>
        </div>

        {/* Card 4: Accepted Orders */}
        <div className="glass-panel p-5 rounded-xl border border-emerald-500/30 space-y-3 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Accepted Orders</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">{stats.acceptedOrders}</div>
            <p className="text-[10px] text-emerald-400 font-semibold mt-1">
              Approved & In Assembly
            </p>
          </div>
        </div>

        {/* Card 5: Rejected Orders */}
        <div className="glass-panel p-5 rounded-xl border border-red-500/30 space-y-3 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider">Rejected Orders</span>
            <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">{stats.rejectedOrders}</div>
            <p className="text-[10px] text-red-400 font-semibold mt-1">
              Declined Specs
            </p>
          </div>
        </div>

      </div>

      {/* TWO COLUMN CONTENT: RECENT ORDERS & USER MANAGEMENT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column 1 & 2: Recent Order Requests */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
              <FileText className="w-5 h-5 text-brand-blue-glow" />
              <span>Recent Customer Order Requests</span>
            </h2>
            <Link href="/admin/orders" className="text-xs text-brand-blue-glow hover:underline font-semibold">
              View All Orders &rarr;
            </Link>
          </div>

          <div className="glass-panel rounded-xl overflow-hidden border border-white/5">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-950/80 border-b border-zinc-800 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    <th className="p-4">Order ID</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Service</th>
                    <th className="p-4">Load</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50 text-xs text-zinc-300">
                  {stats.recentOrders.map(order => (
                    <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-4 font-mono text-brand-blue-glow font-bold">{order.order_number}</td>
                      <td className="p-4">
                        <div className="font-bold text-white">{order.customer_name}</div>
                        <div className="text-[10px] text-zinc-500">{order.customer_email}</div>
                      </td>
                      <td className="p-4 font-semibold">{order.service_requested}</td>
                      <td className="p-4 font-mono">{order.load_requested || "N/A"}</td>
                      <td className="p-4">
                        {order.status === "Accepted" && (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold text-[10px]">
                            Accepted
                          </span>
                        )}
                        {order.status === "Rejected" && (
                          <span className="px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 font-bold text-[10px]">
                            Rejected
                          </span>
                        )}
                        {order.status === "Pending - Not Viewed" && (
                          <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-bold text-[10px] animate-pulse">
                            Pending - Not Viewed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Column 3: Recent User Registrations */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-400" />
            <span>Recent User Registrations</span>
          </h2>

          <div className="glass-panel p-5 rounded-xl border border-white/5 space-y-4">
            <div className="divide-y divide-zinc-800">
              {recentUsers.map((user, idx) => (
                <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-white">{user.name}</p>
                    <p className="text-[10px] text-zinc-500">{user.email}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-mono text-zinc-400 block">{user.date}</span>
                    <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">Auth0 Verified</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* AUDIT LOG FEED SECTION */}
      <div className="space-y-4 border-t border-zinc-800/60 pt-6">
        <h2 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
          <Activity className="w-5 h-5 text-brand-amber" />
          <span>Security Audit Trail & Admin Log Feed</span>
        </h2>

        <div className="glass-panel p-5 rounded-xl border border-white/5">
          <div className="space-y-3">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3 rounded-lg bg-zinc-950/80 border border-zinc-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-brand-blue/10 border border-brand-blue/30 flex items-center justify-center text-brand-blue-glow shrink-0 font-mono text-[10px] font-black">
                    LOG
                  </div>
                  <div>
                    <span className="font-bold text-white">{log.action}</span>
                    <span className="text-zinc-500 ml-2">by {log.changed_by}</span>
                    <p className="text-[10px] font-mono text-zinc-400 mt-0.5">
                      {JSON.stringify(log.details)}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-zinc-500">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
