"use client";

import React, { useState } from "react";
import { 
  Search, 
  Filter, 
  CheckCircle, 
  XCircle, 
  PauseCircle,
  Eye, 
  Clock, 
  Phone, 
  Mail, 
  User, 
  X, 
  RefreshCw,
  Check,
  Trash2,
  Radio
} from "lucide-react";
import { useRealtimeOrders } from "@/hooks/useRealtimeOrders";
import type { OrderRecord, OrderStatus } from "@/types/database";

export default function OrdersManagement() {
  const { orders, loading, refreshOrders } = useRealtimeOrders();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Handle Order Status Update (Accept, Reject, On Hold, Complete)
  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
    setActionLoadingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        refreshOrders();
        if (selectedOrder && (selectedOrder.id === orderId || selectedOrder.order_number === orderId)) {
          setSelectedOrder(prev => prev ? { ...prev, status: newStatus, updated_at: new Date().toISOString() } : null);
        }
      }
    } catch (err) {
      console.error("Order status update failed:", err);
    }
    setActionLoadingId(null);
  };

  // Handle Order Deletion
  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm(`Are you sure you want to delete order ${orderId}? This action cannot be undone.`)) return;
    setActionLoadingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        refreshOrders();
        if (selectedOrder && (selectedOrder.id === orderId || selectedOrder.order_number === orderId)) {
          setSelectedOrder(null);
        }
      }
    } catch (err) {
      console.error("Order deletion failed:", err);
    }
    setActionLoadingId(null);
  };

  // Filtered Orders
  const filteredOrders = orders.filter(o => {
    const matchesSearch = 
      (o.order_number || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.customer_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.customer_email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.customer_phone || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.service || "").toLowerCase().includes(searchTerm.toLowerCase());

    const statusLower = (o.status || "").toLowerCase();
    let matchesStatus = true;
    if (statusFilter !== "All") {
      if (statusFilter === "pending") matchesStatus = statusLower === "pending" || statusLower === "pending - not viewed";
      else matchesStatus = statusLower === statusFilter.toLowerCase();
    }

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/60 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold tracking-[0.2em] text-brand-amber uppercase">ADMIN ORDERS CONSOLE</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
              <Radio className="w-3 h-3 animate-pulse" /> Postgres Realtime
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">Customer Orders & Specifications</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Manage customer specification requests. Actions write to Supabase and update user dashboards in real time.
          </p>
        </div>

        <button 
          onClick={refreshOrders}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-brand-blue-glow" : ""}`} />
          <span>Refresh Table</span>
        </button>
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 glass-panel p-4 rounded-xl border border-white/5">
        
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input 
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by customer name, email, phone, order ID..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-xs"
          />
        </div>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter Status:
          </span>

          {["All", "Pending", "Accepted", "On_Hold", "Completed", "Rejected"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer uppercase ${
                statusFilter === status 
                  ? "bg-brand-blue text-white shadow-lg shadow-brand-blue/20" 
                  : "bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800"
              }`}
            >
              {status}
              {status === "All" && ` (${orders.length})`}
              {status === "Pending" && ` (${orders.filter(o => o.status === "pending" || (o.status as string) === "Pending - Not Viewed").length})`}
              {status === "Accepted" && ` (${orders.filter(o => o.status === "accepted").length})`}
              {status === "On_Hold" && ` (${orders.filter(o => o.status === "on_hold").length})`}
              {status === "Completed" && ` (${orders.filter(o => o.status === "completed").length})`}
              {status === "Rejected" && ` (${orders.filter(o => o.status === "rejected").length})`}
            </button>
          ))}
        </div>

      </div>

      {/* ORDERS MANAGEMENT TABLE */}
      <div className="glass-panel rounded-xl overflow-hidden border border-white/5 shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-950/90 border-b border-zinc-800 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                <th className="p-4">Order ID</th>
                <th className="p-4">Customer Name & Contact</th>
                <th className="p-4">Service Requested</th>
                <th className="p-4">Submitted Date</th>
                <th className="p-4">Current Status</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-xs text-zinc-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-zinc-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-brand-blue-glow mb-2" />
                    <span>Streaming live Supabase orders...</span>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-zinc-500">
                    No order requests match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(order => (
                  <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                    
                    {/* Order ID */}
                    <td className="p-4 font-mono font-bold text-brand-blue-glow">
                      {order.order_number}
                    </td>

                    {/* Customer Info */}
                    <td className="p-4">
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{order.customer_name}</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
                        <Mail className="w-3 h-3 text-zinc-500" />
                        <span>{order.customer_email}</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5 font-mono">
                        <Phone className="w-3 h-3 text-zinc-500" />
                        <span>{order.customer_phone}</span>
                      </div>
                    </td>

                    {/* Service */}
                    <td className="p-4">
                      <div className="font-semibold text-white">{order.service}</div>
                      {order.budget && (
                        <span className="text-[10px] font-mono text-brand-amber block mt-0.5">
                          Load/Budget: {order.budget}
                        </span>
                      )}
                    </td>

                    {/* Date Submitted */}
                    <td className="p-4 font-mono text-[11px] text-zinc-400">
                      {order.created_at ? new Date(order.created_at).toLocaleString() : "Just now"}
                    </td>

                    {/* Current Status */}
                    <td className="p-4">
                      {(order.status === "pending" || (order.status as string) === "Pending - Not Viewed") && (
                        <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-extrabold text-[10px] tracking-wider uppercase inline-flex items-center gap-1.5 animate-pulse">
                          <Clock className="w-3 h-3" />
                          Pending
                        </span>
                      )}

                      {order.status === "accepted" && (
                        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-extrabold text-[10px] tracking-wider uppercase inline-flex items-center gap-1.5">
                          <CheckCircle className="w-3 h-3" />
                          Accepted
                        </span>
                      )}

                      {order.status === "on_hold" && (
                        <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-extrabold text-[10px] tracking-wider uppercase inline-flex items-center gap-1.5">
                          <PauseCircle className="w-3 h-3" />
                          On Hold
                        </span>
                      )}

                      {order.status === "completed" && (
                        <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 font-extrabold text-[10px] tracking-wider uppercase inline-flex items-center gap-1.5">
                          <CheckCircle className="w-3 h-3" />
                          Completed
                        </span>
                      )}

                      {order.status === "rejected" && (
                        <span className="px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 font-extrabold text-[10px] tracking-wider uppercase inline-flex items-center gap-1.5">
                          <XCircle className="w-3 h-3" />
                          Rejected
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-1.5">
                        
                        {/* View Details Button */}
                        <button 
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-all cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Accept Button */}
                        <button 
                          onClick={() => handleUpdateStatus(order.id, "accepted")}
                          disabled={actionLoadingId === order.id || order.status === "accepted"}
                          className={`px-2.5 py-1 rounded font-bold text-[10px] uppercase flex items-center gap-1 transition-all cursor-pointer ${
                            order.status === "accepted" 
                              ? "bg-emerald-950/40 text-emerald-600 border border-emerald-900/30 cursor-not-allowed" 
                              : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20"
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>Accept</span>
                        </button>

                        {/* Complete Button */}
                        <button 
                          onClick={() => handleUpdateStatus(order.id, "completed")}
                          disabled={actionLoadingId === order.id || order.status === "completed"}
                          className={`px-2.5 py-1 rounded font-bold text-[10px] uppercase flex items-center gap-1 transition-all cursor-pointer ${
                            order.status === "completed" 
                              ? "bg-blue-950/40 text-blue-600 border border-blue-900/30 cursor-not-allowed" 
                              : "bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20"
                          }`}
                        >
                          <span>Complete</span>
                        </button>

                        {/* Reject Button */}
                        <button 
                          onClick={() => handleUpdateStatus(order.id, "rejected")}
                          disabled={actionLoadingId === order.id || order.status === "rejected"}
                          className={`px-2.5 py-1 rounded font-bold text-[10px] uppercase flex items-center gap-1 transition-all cursor-pointer ${
                            order.status === "rejected" 
                              ? "bg-red-950/40 text-red-600 border border-red-900/30 cursor-not-allowed" 
                              : "bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-600/20"
                          }`}
                        >
                          <X className="w-3 h-3" />
                          <span>Reject</span>
                        </button>

                        {/* Delete Button */}
                        <button 
                          onClick={() => handleDeleteOrder(order.id)}
                          disabled={actionLoadingId === order.id}
                          className="p-1.5 rounded bg-zinc-900 hover:bg-red-950/60 border border-zinc-800 hover:border-red-800 text-zinc-400 hover:text-red-400 transition-all cursor-pointer"
                          title="Delete Order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COMPLETE ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]">
          <div className="glass-panel w-full max-w-xl rounded-2xl p-6 sm:p-8 relative shadow-[0_0_50px_rgba(0,102,255,0.25)] border border-white/10 space-y-6 max-h-[90vh] overflow-y-auto">
            
            {/* Close Button */}
            <button 
              onClick={() => setSelectedOrder(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              &times;
            </button>

            {/* Modal Header */}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black tracking-widest text-brand-blue-glow uppercase">ORDER DETAILS</span>
                <span className="font-mono text-xs text-zinc-500">({selectedOrder.order_number})</span>
              </div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight mt-1">
                {selectedOrder.service}
              </h2>
            </div>

            {/* Customer Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-zinc-950 border border-zinc-800/80">
              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Customer Name</span>
                <p className="text-sm font-bold text-white mt-0.5">{selectedOrder.customer_name}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Target Load / Budget</span>
                <p className="text-sm font-mono text-brand-amber font-bold mt-0.5">{selectedOrder.budget || "Not Specified"}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Customer Email</span>
                <p className="text-xs font-mono text-zinc-300 mt-0.5">{selectedOrder.customer_email}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Customer Phone</span>
                <p className="text-xs font-mono text-zinc-300 mt-0.5">{selectedOrder.customer_phone}</p>
              </div>
            </div>

            {/* Specification Message */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Project Specification Description</span>
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 leading-relaxed font-mono whitespace-pre-wrap">
                {selectedOrder.description || "No custom message provided. Appliance estimation parameters applied."}
              </div>
            </div>

            {/* Status & Timestamps */}
            <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-800">
              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase block">Current Status</span>
                <span className="font-bold text-white uppercase mt-0.5 block">{selectedOrder.status}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-zinc-500 uppercase block">Submitted</span>
                <span className="font-mono text-zinc-400 mt-0.5 block">
                  {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString() : "Just now"}
                </span>
              </div>
            </div>

            {/* Action Buttons inside Modal */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4">
              <button 
                onClick={() => handleUpdateStatus(selectedOrder.id, "accepted")}
                disabled={selectedOrder.status === "accepted"}
                className="py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-extrabold text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>ACCEPT</span>
              </button>

              <button 
                onClick={() => handleUpdateStatus(selectedOrder.id, "on_hold")}
                disabled={selectedOrder.status === "on_hold"}
                className="py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-extrabold text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <PauseCircle className="w-3.5 h-3.5" />
                <span>HOLD</span>
              </button>

              <button 
                onClick={() => handleUpdateStatus(selectedOrder.id, "completed")}
                disabled={selectedOrder.status === "completed"}
                className="py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-extrabold text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>COMPLETE</span>
              </button>

              <button 
                onClick={() => handleUpdateStatus(selectedOrder.id, "rejected")}
                disabled={selectedOrder.status === "rejected"}
                className="py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-extrabold text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>REJECT</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
