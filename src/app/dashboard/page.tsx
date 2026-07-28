"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { 
  Zap, 
  Cpu, 
  Layers, 
  Wrench, 
  Shield, 
  CheckCircle, 
  Phone, 
  Mail, 
  ArrowRight, 
  Calculator, 
  Clock, 
  LayoutDashboard,
  Package,
  Activity,
  SlidersHorizontal,
  Bell,
  Settings,
  User,
  Power,
  TrendingUp,
  AlertTriangle,
  RotateCcw,
  LogOut,
  Plus
} from "lucide-react";
import { getUserOrders, createQuoteRequest, createOrder, syncUserToSupabase, isAdminEmail } from "@/lib/supabase";
import { useRealtimeOrders } from "@/hooks/useRealtimeOrders";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";

// Types
interface Order {
  id: string;
  name: string;
  service: string;
  load: string;
  date: string;
  status: "Pending - Not Viewed" | "Accepted" | "Rejected" | "ordered" | "pending" | "received";
}

interface Appliance {
  id: string;
  name: string;
  wattage: number;
  count: number;
}

export default function Dashboard() {
  // Navigation
  const [activeTab, setActiveTab] = useState<"overview" | "services" | "estimator" | "telemetry" | "orders" | "intake">("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState<Array<{ id: number; text: string; time: string }>>([]);
  const [showAlerts, setShowAlerts] = useState(false);

  // Dynamic Orders State (starts empty for new user sessions)
  const [orders, setOrders] = useState<Order[]>([]);

  // Load Estimator State
  const [estCategory, setEstCategory] = useState<"home" | "office" | "factory">("home");
  const [appliances, setAppliances] = useState<Appliance[]>([
    { id: "lights", name: "LED Lighting", wattage: 10, count: 12 },
    { id: "fridge", name: "Smart Fridge/AC", wattage: 800, count: 1 },
    { id: "server", name: "Office/Server Stack", wattage: 1500, count: 0 },
    { id: "motor", name: "Induction Motors", wattage: 3000, count: 0 },
  ]);
  const [estLoad, setEstLoad] = useState(0.92);

  // Floating Intake Center Modal State
  const [isIntakeModalOpen, setIsIntakeModalOpen] = useState(false);
  const [modalFormData, setModalFormData] = useState({
    name: "",
    email: "",
    org: "",
    service: "Backup Systems",
    load: "",
    msg: ""
  });
  const [modalFormSubmitted, setModalFormSubmitted] = useState(false);
  const [modalFormLoading, setModalFormLoading] = useState(false);

  // Telemetry Simulation State
  const [breakers, setBreakers] = useState({
    hvac: true,
    production: true,
    lighting: true,
    servers: true
  });
  const [telemetry, setTelemetry] = useState({
    vL1: 239.4,
    vL2: 240.1,
    vL3: 238.8,
    amps: 84.5,
    pf: 0.88,
    temp: 34.2,
    hz: 50.02
  });

  // User profile state from Auth0
  const [userProfile, setUserProfile] = useState<{ email?: string; name?: string; sub?: string } | null>(null);

  // Load Auth0 profile, process pending quote drafts, and fetch Supabase orders
  useEffect(() => {
    async function loadDashboardData() {
      let currentEmail = "";
      let currentSub = "";

      // 1. Fetch user session profile
      try {
        const res = await fetch("/auth/profile");
        if (res.ok) {
          const profile = await res.json();
          if (profile && profile.email) {
            setUserProfile(profile);
            currentEmail = profile.email;
            currentSub = profile.sub || "";
            // Sync user profile to Supabase database users & admin_users tables
            syncUserToSupabase(profile).catch(e => console.warn("User sync notice:", e));

            // If user is an authorized administrator, redirect directly to Admin Dashboard
            if (isAdminEmail(profile.email)) {
              window.location.href = "/admin";
              return;
            }
          }
        }
      } catch (err) {
        console.warn("Auth0 profile load notice:", err);
      }

      // 2. Check for pending quote draft in localStorage saved before Auth0 redirect
      const pendingDraftStr = localStorage.getItem("musachi_quote_draft");
      const pendingFlag = localStorage.getItem("musachi_quote_pending_submission");

      if (pendingDraftStr && pendingFlag === "true") {
        try {
          const draft = JSON.parse(pendingDraftStr);
          // Clear keys immediately to prevent duplicate submissions
          localStorage.removeItem("musachi_quote_draft");
          localStorage.removeItem("musachi_quote_pending_submission");

          // Save to Supabase quote_requests & orders via backend API
          const quoteRes = await fetch("/api/quote", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              full_name: draft.fullName || draft.name || "Customer",
              company_name: draft.companyName || draft.org || undefined,
              email: currentEmail || draft.email || "customer@musachi.co.ke",
              phone: draft.phone || "+254 700 000 000",
              project_type: draft.projectType || draft.service || "Power Backup Systems",
              project_description: draft.projectDescription || draft.msg || "Specification quote request",
              budget: draft.budget || draft.load || undefined,
              preferred_timeline: draft.preferredTimeline || "1-2 Weeks",
              additional_notes: draft.additionalNotes || undefined,
              auth0_user_id: currentSub || undefined,
            })
          });

          const newOrderId = `MUSA-QUO-${Math.floor(1000 + Math.random() * 9000)}`;
          const newOrder: Order = {
            id: newOrderId,
            name: `${draft.projectType || draft.service || "Power Backup"} Specification`,
            service: draft.projectType || draft.service || "Power Backup Systems",
            load: draft.budget || draft.load || "Custom Load",
            date: new Date().toISOString().split("T")[0],
            status: "ordered"
          };

          setOrders(prev => [newOrder, ...prev]);
          setNotifications(prev => [
            { id: Date.now(), text: `Quote request ${newOrderId} successfully submitted to Admin!`, time: "Just now" },
            ...prev
          ]);
          setActiveTab("orders");

        } catch (e) {
          console.error("Error restoring pending quote draft:", e);
        }
      }

      // 3. Sync live Supabase orders strictly belonging to current authenticated user
      try {
        if (currentEmail || currentSub) {
          const dbOrders = await getUserOrders(currentEmail, currentSub);
          if (dbOrders && dbOrders.length > 0) {
            const formatted: Order[] = dbOrders.map(o => ({
              id: o.order_number || o.id,
              name: `${o.service} (${o.customer_name})`,
              service: o.service,
              load: o.budget || "N/A",
              date: o.created_at ? o.created_at.split("T")[0] : new Date().toISOString().split("T")[0],
              status: (o.status as string) === "Pending - Not Viewed" ? "pending" : (o.status as string) === "Accepted" ? "received" : (o.status as any)
            }));

            setOrders(prev => {
              const existingIds = new Set(formatted.map(item => item.id));
              const uniqueNew = prev.filter(item => !existingIds.has(item.id));
              return [...uniqueNew, ...formatted];
            });
          }
        }
      } catch (err) {
        console.warn("Supabase orders fetch notice:", err);
      }
    }

    loadDashboardData();
  }, []);

  // Calculate Estimator load
  useEffect(() => {
    let sum = 0;
    appliances.forEach(item => {
      sum += item.wattage * item.count;
    });
    setEstLoad(parseFloat((sum / 1000).toFixed(2)));
  }, [appliances]);

  const updateApplianceCount = (id: string, delta: number) => {
    setAppliances(prev => 
      prev.map(item => item.id === id ? { ...item, count: Math.max(0, item.count + delta) } : item)
    );
  };

  const handleCreateOrder = () => {
    if (estLoad === 0) return;
    const newId = `MUSA-SPEC-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: newId,
      name: `${estCategory.toUpperCase()} Custom Setup Specification`,
      service: estLoad > 10 ? "Transformers & Substation" : "Backup Systems",
      load: `${estLoad} kW`,
      date: new Date().toISOString().split('T')[0],
      status: "ordered"
    };

    setOrders(prev => [newOrder, ...prev]);
    setNotifications(prev => [
      { id: Date.now(), text: `New specification order ${newId} submitted.`, time: "Just now" },
      ...prev
    ]);
    setActiveTab("orders");
  };

  const handleModalFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setModalFormLoading(true);
    setTimeout(() => {
      setModalFormLoading(false);
      setModalFormSubmitted(true);
      
      const newId = `MUSA-SPEC-${Math.floor(1000 + Math.random() * 9000)}`;
      const newOrder: Order = {
        id: newId,
        name: `${modalFormData.service} Specification Profile`,
        service: modalFormData.service,
        load: modalFormData.load || "Not Specified",
        date: new Date().toISOString().split('T')[0],
        status: "ordered"
      };

      setOrders(prev => [newOrder, ...prev]);
      setNotifications(prev => [
        { id: Date.now(), text: `New spec request ${newId} submitted via Intake Center.`, time: "Just now" },
        ...prev
      ]);
    }, 1800);
  };

  // Telemetry fluctuation & calculation loop
  useEffect(() => {
    const timer = setInterval(() => {
      // Base load based on active breakers
      let baseAmps = 0;
      if (breakers.servers) baseAmps += 35;
      if (breakers.hvac) baseAmps += 25;
      if (breakers.production) baseAmps += 45;
      if (breakers.lighting) baseAmps += 10;

      // Add small fluctuation
      const noise = (Math.random() - 0.5) * 2;
      const finalAmps = baseAmps > 0 ? parseFloat((baseAmps + noise).toFixed(1)) : 0;

      // Voltages slightly drop as load current increases (Ohm's law simulation)
      const voltDrop = finalAmps * 0.05;
      const vL1 = parseFloat((240 - voltDrop + (Math.random() - 0.5) * 0.8).toFixed(1));
      const vL2 = parseFloat((241 - voltDrop + (Math.random() - 0.5) * 0.6).toFixed(1));
      const vL3 = parseFloat((239 - voltDrop + (Math.random() - 0.5) * 0.7).toFixed(1));

      // Frequency fluctuation
      const hz = parseFloat((50 + (Math.random() - 0.5) * 0.04).toFixed(2));

      // Temperature simulation (higher load -> higher temp)
      const targetTemp = 25 + (finalAmps * 0.15);
      const tempDiff = targetTemp - telemetry.temp;
      const temp = parseFloat((telemetry.temp + tempDiff * 0.1).toFixed(1));

      // Power Factor changes based on inductive load (production)
      let pf = 0.94;
      if (breakers.production) pf = 0.84; // Inductive load drops power factor

      setTelemetry({
        vL1, vL2, vL3, amps: finalAmps, pf, temp, hz
      });
    }, 1500);

    return () => clearInterval(timer);
  }, [breakers, telemetry.temp]);

  const toggleBreaker = (key: keyof typeof breakers) => {
    setBreakers(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getStatusBadge = (status: Order["status"]) => {
    switch (status) {
      case "Accepted":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Accepted
          </span>
        );
      case "Rejected":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-red-500/10 border border-red-500/30 text-red-400">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
            Rejected
          </span>
        );
      case "Pending - Not Viewed":
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/10 border border-amber-500/30 text-amber-400 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            Pending - Not Viewed
          </span>
        );
      case "ordered":
      case "received":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-brand-blue/10 border border-brand-blue/30 text-brand-blue-glow">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-blue-glow"></span>
            {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex relative font-sans overflow-hidden">
      {/* Grid background */}
      <div className="tech-grid absolute inset-0 opacity-[0.8] pointer-events-none z-0"></div>
      
      {/* SIDEBAR NAVIGATION */}
      <aside className={`glass-panel border-r border-white/5 relative z-10 flex flex-col justify-between transition-all duration-300 ${
        sidebarCollapsed ? "w-20" : "w-64"
      }`}>
        
        <div className="space-y-6 pt-6">
          {/* Logo brand horizontal */}
          <div className="px-4 flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3 focus:outline-none">
              <div className="relative w-10 h-10 shrink-0">
                <Image src="/logo.svg" alt="Logo" fill className="object-contain" />
              </div>
              {!sidebarCollapsed && (
                <div className="flex flex-col text-left">
                  <span className="text-sm font-black tracking-wider text-white uppercase leading-none">MUSACHI</span>
                  <span className="text-[7px] font-bold tracking-[0.25em] text-brand-blue-glow uppercase leading-none mt-1">ELECTRICAL</span>
                </div>
              )}
            </Link>
          </div>

          {/* Nav list */}
          <nav className="space-y-1.5 px-3">
            <button 
              onClick={() => setActiveTab("overview")}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-bold tracking-wide transition-all ${
                activeTab === "overview" 
                  ? "bg-brand-blue text-white shadow-lg shadow-brand-blue/20" 
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <LayoutDashboard className="w-5 h-5 shrink-0" />
              {!sidebarCollapsed && <span>Overview</span>}
            </button>

            <button 
              onClick={() => setActiveTab("services")}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-bold tracking-wide transition-all ${
                activeTab === "services" 
                  ? "bg-brand-blue text-white shadow-lg shadow-brand-blue/20" 
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Package className="w-5 h-5 shrink-0" />
              {!sidebarCollapsed && <span>Services</span>}
            </button>

            <button 
              onClick={() => setActiveTab("estimator")}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-bold tracking-wide transition-all ${
                activeTab === "estimator" 
                  ? "bg-brand-blue text-white shadow-lg shadow-brand-blue/20" 
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Calculator className="w-5 h-5 shrink-0" />
              {!sidebarCollapsed && <span>Load Estimator</span>}
            </button>

            <button 
              onClick={() => setActiveTab("telemetry")}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-bold tracking-wide transition-all ${
                activeTab === "telemetry" 
                  ? "bg-brand-blue text-white shadow-lg shadow-brand-blue/20" 
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Activity className="w-5 h-5 shrink-0" />
              {!sidebarCollapsed && <span>Technology Panel</span>}
            </button>

            <button 
              onClick={() => setActiveTab("orders")}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-bold tracking-wide transition-all relative ${
                activeTab === "orders" 
                  ? "bg-brand-blue text-white shadow-lg shadow-brand-blue/20" 
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Clock className="w-5 h-5 shrink-0" />
              {!sidebarCollapsed && <span>Order Tracking</span>}
              {!sidebarCollapsed && orders.filter(o => o.status === "ordered").length > 0 && (
                <span className="absolute right-3 top-3.5 bg-brand-amber text-black font-extrabold text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center">
                  {orders.filter(o => o.status === "ordered").length}
                </span>
              )}
            </button>

            <button 
              onClick={() => setActiveTab("intake")}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-bold tracking-wide transition-all relative ${
                activeTab === "intake" 
                  ? "bg-brand-blue text-white shadow-lg shadow-brand-blue/20" 
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Mail className="w-5 h-5 shrink-0" />
              {!sidebarCollapsed && <span>Intake Center</span>}
            </button>
          </nav>
        </div>

        {/* Sidebar Footer collapse button */}
        <div className="p-4 border-t border-white/5">
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full py-2 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {!sidebarCollapsed && <span>Collapse Sidebar</span>}
          </button>
        </div>

      </aside>

      {/* MAIN VIEWPORT CONTAINER */}
      <div className="flex-1 flex flex-col overflow-y-auto relative z-10">
        
        {/* TOP DASHBOARD CONTROL BAR */}
        <header className="h-20 glass-panel border-b border-white/5 px-6 sm:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest hidden sm:inline">CONSOLE UPTIME</span>
            <span className="px-2 py-0.5 bg-green-500/10 border border-green-500/30 text-green-400 rounded text-[10px] font-mono font-bold uppercase animate-pulse">
              Grid Online
            </span>
          </div>

          <div className="flex items-center gap-6">
            
            {/* Notifications panel */}
            <div className="relative">
              <button 
                onClick={() => setShowAlerts(!showAlerts)}
                className="w-10 h-10 rounded-lg bg-zinc-900/60 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white transition-colors relative cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-brand-orange"></span>
              </button>

              {showAlerts && (
                <div className="absolute right-0 mt-2 w-80 glass-panel p-4 rounded-xl border border-white/10 shadow-2xl z-50 space-y-3">
                  <h4 className="text-xs font-black text-white tracking-widest uppercase border-b border-zinc-800 pb-2">ALERT FEED</h4>
                  <div className="space-y-2">
                    {notifications.map(n => (
                      <div key={n.id} className="text-xs p-2 rounded bg-zinc-900/80 border border-zinc-800 space-y-1">
                        <p className="text-zinc-300 leading-normal">{n.text}</p>
                        <span className="text-[9px] text-zinc-500 font-mono block text-right">{n.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile badge */}
            <div className="flex items-center gap-3 pl-4 border-l border-zinc-800">
              <div className="w-10 h-10 rounded-lg bg-brand-blue/15 border border-brand-blue/30 flex items-center justify-center text-brand-blue-glow shrink-0 font-bold">
                <User className="w-5 h-5" />
              </div>
              <div className="flex flex-col text-left hidden md:flex">
                <span className="text-xs font-black text-white truncate max-w-[140px]">
                  {userProfile?.name || userProfile?.email || "AUTHENTICATED ENGINEER"}
                </span>
                <span className="text-[10px] text-zinc-400 font-mono truncate max-w-[140px]">
                  {userProfile?.email || "Auth0 Session Active"}
                </span>
              </div>
              <a
                href="/auth/logout"
                className="p-2 rounded-lg bg-red-950/30 hover:bg-red-950/60 border border-red-900/40 text-red-400 hover:text-red-300 text-xs transition-all flex items-center gap-1 ml-2"
                title="Log out of Auth0 session"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden lg:inline text-[11px] font-bold">Logout</span>
              </a>
            </div>

          </div>
        </header>

        {/* WORKSPACE AREA */}
        <main className="p-6 sm:p-8 flex-1">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-8 animate-[fadeIn_0.3s_ease-out]">
              
              {/* Heading */}
              <div>
                <span className="text-[10px] font-bold text-brand-blue-glow tracking-widest uppercase">MUSACHI ELECTRICAL</span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight mt-0.5">Control Center Overview</h1>
              </div>

              {/* Status telemetry widget cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="glass-panel p-6 rounded-xl space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Total Active Loads</span>
                    <Activity className="w-5 h-5 text-brand-blue-glow" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-3xl font-extrabold font-mono text-white">{(telemetry.amps * 0.415 * 1.732 * telemetry.pf).toFixed(1)} kW</p>
                    <p className="text-[10px] text-zinc-500">Sum of active breaker circuits</p>
                  </div>
                </div>

                <div className="glass-panel p-6 rounded-xl space-y-4 border-l-2 border-brand-amber">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Order Tracking Status</span>
                    <Clock className="w-5 h-5 text-brand-amber" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-3xl font-extrabold font-mono text-white">{orders.length} Active</p>
                    <p className="text-[10px] text-zinc-500">{orders.filter(o => o.status === "ordered").length} awaiting design review</p>
                  </div>
                </div>

                <div className="glass-panel p-6 rounded-xl space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">System Power Factor</span>
                    <Zap className="w-5 h-5 text-brand-blue-glow" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-3xl font-extrabold font-mono text-white">{telemetry.pf}</p>
                    <span className={`text-[10px] font-bold uppercase ${telemetry.pf >= 0.88 ? 'text-green-400' : 'text-brand-amber'}`}>
                      {telemetry.pf >= 0.88 ? 'Optimal (Active PFC)' : 'Inductive / Lagging'}
                    </span>
                  </div>
                </div>

              </div>

              {/* Main row: Tracking quicklist + breaker quick telemetry */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Orders list (7 cols) */}
                <div className="lg:col-span-7 glass-panel p-6 rounded-xl space-y-4">
                  <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                    <h3 className="text-sm font-black text-white tracking-wider uppercase">Active Specifications</h3>
                    <button 
                      onClick={() => setActiveTab("estimator")}
                      className="px-3 py-1 rounded bg-brand-blue/10 border border-brand-blue/30 text-brand-blue-glow text-xs font-bold hover:bg-brand-blue hover:text-white transition-all flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Spec Design
                    </button>
                  </div>

                  <div className="divide-y divide-zinc-800/60">
                    {orders.length === 0 ? (
                      <div className="py-8 text-center space-y-2">
                        <Package className="w-7 h-7 text-zinc-600 mx-auto" />
                        <p className="text-xs font-semibold text-zinc-400">No active specification orders yet</p>
                        <p className="text-[10px] text-zinc-500">Submit your requirements via the Intake Center tab to request an engineering quotation.</p>
                      </div>
                    ) : (
                      orders.slice(0, 3).map(o => (
                        <div key={o.id} className="py-3 flex justify-between items-center">
                          <div>
                            <p className="text-sm font-semibold text-white">{o.name}</p>
                            <div className="flex gap-2 text-[10px] text-zinc-500 mt-1 font-mono">
                              <span>ID: {o.id}</span>
                              <span>•</span>
                              <span>{o.load}</span>
                            </div>
                          </div>
                          {getStatusBadge(o.status)}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Simulated Telemetry Switchboard (5 cols) */}
                <div className="lg:col-span-5 glass-panel p-6 rounded-xl space-y-4">
                  <h3 className="text-sm font-black text-white tracking-wider uppercase border-b border-zinc-800 pb-3">
                    Cabinet Circuit Breakers
                  </h3>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
                      <div>
                        <h4 className="text-white text-xs font-semibold">CB-1: Plant HVAC</h4>
                        <p className="text-[9px] text-zinc-500 font-mono">25A load limit • Inductive</p>
                      </div>
                      <button 
                        onClick={() => toggleBreaker("hvac")}
                        className={`w-10 h-6 rounded-full p-1 transition-all ${
                          breakers.hvac ? "bg-green-600 flex justify-end" : "bg-zinc-800 flex justify-start"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white block"></span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
                      <div>
                        <h4 className="text-white text-xs font-semibold">CB-2: Server Stacks</h4>
                        <p className="text-[9px] text-zinc-500 font-mono">35A load limit • Continuous</p>
                      </div>
                      <button 
                        onClick={() => toggleBreaker("servers")}
                        className={`w-10 h-6 rounded-full p-1 transition-all ${
                          breakers.servers ? "bg-green-600 flex justify-end" : "bg-zinc-800 flex justify-start"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white block"></span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
                      <div>
                        <h4 className="text-white text-xs font-semibold">CB-3: Production Conveyors</h4>
                        <p className="text-[9px] text-zinc-500 font-mono">45A load limit • Motor</p>
                      </div>
                      <button 
                        onClick={() => toggleBreaker("production")}
                        className={`w-10 h-6 rounded-full p-1 transition-all ${
                          breakers.production ? "bg-green-600 flex justify-end" : "bg-zinc-800 flex justify-start"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white block"></span>
                      </button>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: SERVICES */}
          {activeTab === "services" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
              <div>
                <span className="text-[10px] font-bold text-brand-blue-glow tracking-widest uppercase">ENGINEERING CATALOG</span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight mt-0.5">Active Engineering Services</h1>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Card 1: Power Backup Systems */}
                <div className="glass-panel rounded-xl overflow-hidden flex flex-col group border border-white/5">
                  <div className="relative h-40 w-full">
                    <Image 
                      src="/images/power-backup.png" 
                      alt="Power Backup Systems" 
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
                  </div>
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <Zap className="w-5 h-5 text-brand-amber" />
                        <h3 className="text-base font-bold text-white tracking-wide">Power Backup Systems</h3>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Standby generators, online double-conversion UPS, and commercial solar systems built for continuous power uptime.
                      </p>
                      <ul className="text-[10px] text-zinc-500 space-y-1 pt-1.5">
                        <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-blue-glow" /> ATS Panel Engineering</li>
                        <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-blue-glow" /> Battery Storage Commissioning</li>
                      </ul>
                    </div>
                    <button 
                      onClick={() => { setActiveTab("estimator"); setEstCategory("office"); }}
                      className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-white font-bold text-xs rounded transition-all cursor-pointer"
                    >
                      Configure Estimator Load
                    </button>
                  </div>
                </div>

                {/* Card 2: Control Panels & Automation */}
                <div className="glass-panel rounded-xl overflow-hidden flex flex-col group border border-white/5">
                  <div className="relative h-40 w-full">
                    <Image 
                      src="/images/control-panels.png" 
                      alt="Custom Control Panels" 
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
                  </div>
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <Cpu className="w-5 h-5 text-brand-blue-glow" />
                        <h3 className="text-base font-bold text-white tracking-wide">Control Panels & Automation</h3>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Design, wiring, and programming of custom industrial motor control centers, PLCs, and synchronizing panels.
                      </p>
                      <ul className="text-[10px] text-zinc-500 space-y-1 pt-1.5">
                        <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-blue-glow" /> Siemens, Schneider PLC Logic</li>
                        <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-blue-glow" /> Customized Switchgear Wiring</li>
                      </ul>
                    </div>
                    <button 
                      onClick={() => setActiveTab("telemetry")}
                      className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-white font-bold text-xs rounded transition-all cursor-pointer"
                    >
                      Open Telemetry Panel
                    </button>
                  </div>
                </div>

                {/* Card 3: Substation & Transformers */}
                <div className="glass-panel rounded-xl overflow-hidden flex flex-col group border border-white/5">
                  <div className="relative h-40 w-full">
                    <Image 
                      src="/images/transformers.png" 
                      alt="Substation Transformers" 
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
                  </div>
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <Layers className="w-5 h-5 text-brand-blue-glow" />
                        <h3 className="text-base font-bold text-white tracking-wide">Substation & Transformers</h3>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Medium-voltage installations, DGA oil filtration, testing, and servicing of distribution transformers.
                      </p>
                      <ul className="text-[10px] text-zinc-500 space-y-1 pt-1.5">
                        <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-blue-glow" /> Transformer Mounting & Cabling</li>
                        <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-blue-glow" /> RMU and switchgear assembly</li>
                      </ul>
                    </div>
                    <button 
                      onClick={() => {
                        setModalFormData(prev => ({ ...prev, service: "Transformers & Substation" }));
                        setIsIntakeModalOpen(true);
                      }}
                      className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-white font-bold text-xs rounded transition-all cursor-pointer"
                    >
                      Request Design Spec
                    </button>
                  </div>
                </div>

                {/* Card 4: General Electrical Works */}
                <div className="glass-panel rounded-xl overflow-hidden flex flex-col group border border-white/5">
                  <div className="relative h-40 w-full">
                    <Image 
                      src="/images/general-works.png" 
                      alt="General Electrical Works" 
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
                  </div>
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <Wrench className="w-5 h-5 text-brand-silver" />
                        <h3 className="text-base font-bold text-white tracking-wide">General Electrical Works</h3>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Residential, commercial, and industrial wiring, thermal imaging, power factor audits, and EPRA certifications.
                      </p>
                      <ul className="text-[10px] text-zinc-500 space-y-1 pt-1.5">
                        <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-blue-glow" /> Power Factor Correction audits</li>
                        <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-blue-glow" /> Compliance Testing & EPRA Sign-off</li>
                      </ul>
                    </div>
                    <button 
                      onClick={() => {
                        setModalFormData(prev => ({ ...prev, service: "General Electrical Works" }));
                        setIsIntakeModalOpen(true);
                      }}
                      className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-white font-bold text-xs rounded transition-all cursor-pointer"
                    >
                      Schedule Site Audit
                    </button>
                  </div>
                </div>

              </div>

              {/* Centered Modal Trigger Button */}
              <div className="flex justify-center mt-12 col-span-1 md:col-span-2">
                <button 
                  onClick={() => {
                    setModalFormData(prev => ({ ...prev, service: "Backup Systems" }));
                    setIsIntakeModalOpen(true);
                  }}
                  className="px-8 py-3 rounded-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-extrabold text-xs tracking-widest uppercase transition-all shadow-[0_0_20px_rgba(0,102,255,0.3)] hover:shadow-[0_0_35px_rgba(0,102,255,0.5)] flex items-center justify-center gap-2 group cursor-pointer active:scale-95"
                >
                  Open Quote Intake Center
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: LOAD ESTIMATOR */}
          {activeTab === "estimator" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease-out] max-w-4xl mx-auto">
              
              <div>
                <span className="text-[10px] font-bold text-brand-blue-glow tracking-widest uppercase">SYSTEM DESIGNER</span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight mt-0.5">Dashboard Load Estimator</h1>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                
                {/* Inputs (7 cols) */}
                <div className="md:col-span-7 glass-panel p-6 rounded-xl space-y-6">
                  
                  {/* Category toggle */}
                  <div className="grid grid-cols-3 gap-2 bg-zinc-950 p-1 rounded border border-zinc-800">
                    <button 
                      onClick={() => setEstCategory("home")}
                      className={`py-1.5 rounded font-bold text-[10px] tracking-wider uppercase transition-all ${
                        estCategory === "home" ? "bg-brand-blue text-white" : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      Home
                    </button>
                    <button 
                      onClick={() => setEstCategory("office")}
                      className={`py-1.5 rounded font-bold text-[10px] tracking-wider uppercase transition-all ${
                        estCategory === "office" ? "bg-brand-blue text-white" : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      Office
                    </button>
                    <button 
                      onClick={() => setEstCategory("factory")}
                      className={`py-1.5 rounded font-bold text-[10px] tracking-wider uppercase transition-all ${
                        estCategory === "factory" ? "bg-brand-blue text-white" : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      Factory
                    </button>
                  </div>

                  {/* Dynamic slider/counters */}
                  <div className="space-y-4">
                    {appliances.map(item => (
                      <div key={item.id} className="flex justify-between items-center p-2.5 rounded bg-zinc-900/60 border border-zinc-800">
                        <div>
                          <p className="text-white text-xs font-semibold">{item.name}</p>
                          <p className="text-[10px] text-zinc-500">{item.wattage >= 1000 ? `${item.wattage/1000}kW` : `${item.wattage}W`}</p>
                        </div>

                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => updateApplianceCount(item.id, -1)}
                            className="w-7 h-7 bg-zinc-800 border border-zinc-700 rounded flex items-center justify-center text-white text-xs hover:bg-zinc-700"
                          >
                            -
                          </button>
                          <span className="text-xs font-mono font-bold text-white w-4 text-center">{item.count}</span>
                          <button 
                            onClick={() => updateApplianceCount(item.id, 1)}
                            className="w-7 h-7 bg-zinc-800 border border-zinc-700 rounded flex items-center justify-center text-white text-xs hover:bg-zinc-700"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Calculations summary */}
                  <div className="p-4 rounded-lg bg-zinc-950 border border-zinc-800 flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Estimated Power Peak</p>
                      <p className="text-2xl font-extrabold font-mono text-brand-blue-glow mt-0.5">{estLoad} kW</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">KVA demand</p>
                      <p className="text-lg font-extrabold font-mono text-zinc-400 mt-0.5">{(estLoad/0.8).toFixed(1)} kVA</p>
                    </div>
                  </div>

                </div>

                {/* Recommended Spec & Submit (5 cols) */}
                <div className="md:col-span-5 glass-panel p-6 rounded-xl border-l-2 border-brand-amber bg-zinc-950/40 space-y-6">
                  
                  <div>
                    <span className="text-[10px] font-bold text-brand-amber tracking-widest uppercase">DYNAMIC RECOMMENDATION</span>
                    <h3 className="text-base font-bold text-white mt-1">Recommended Solution</h3>
                  </div>

                  {estLoad > 0 ? (
                    <div className="space-y-4">
                      <div className="p-3 bg-zinc-900 border border-zinc-800 rounded">
                        <p className="text-white text-xs font-bold">
                          {estLoad < 4 ? "Musachi Hybrid Solar-UPS 5kVA" : "Musachi Standby Generator Set 35kVA"}
                        </p>
                        <p className="text-[10px] text-zinc-500 mt-1">
                          Provides clean power stability and protection during grid outages.
                        </p>
                      </div>

                      <button 
                        onClick={handleCreateOrder}
                        className="w-full py-3 bg-brand-amber hover:bg-brand-amber/95 text-black font-extrabold text-[10px] tracking-wider uppercase rounded transition-all shadow-[0_0_15px_rgba(255,159,10,0.2)] hover:shadow-[0_0_25px_rgba(255,159,10,0.4)] flex items-center justify-center gap-1.5"
                      >
                        Create Specification Order
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="py-12 text-center text-zinc-600 text-xs border border-dashed border-zinc-800 rounded-lg">
                      Adjust quantities on the left to review recommended specs.
                    </div>
                  )}

                </div>

              </div>

            </div>
          )}

          {/* TAB 4: TELEMETRY PANEL */}
          {activeTab === "telemetry" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
              
              <div>
                <span className="text-[10px] font-bold text-brand-blue-glow tracking-widest uppercase">SIMULATION TELEMETRY</span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight mt-0.5">Control Cabinet Telemetry</h1>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Left side: interactive breakers (5 cols) */}
                <div className="lg:col-span-5 glass-panel p-6 rounded-xl space-y-4">
                  <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                    <h3 className="text-sm font-black text-white tracking-wider uppercase">Active Circuit Controls</h3>
                    <button 
                      onClick={() => setBreakers({hvac: false, production: false, lighting: false, servers: false})}
                      className="text-[10px] font-bold text-brand-orange hover:underline uppercase flex items-center gap-1"
                    >
                      <Power className="w-3 h-3" /> Kill All
                    </button>
                  </div>

                  <div className="space-y-3">
                    {Object.entries(breakers).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
                        <div>
                          <h4 className="text-white text-xs font-semibold uppercase">CB: {key}</h4>
                          <span className={`text-[9px] font-mono font-bold uppercase ${value ? 'text-green-400' : 'text-zinc-600'}`}>
                            {value ? 'Closed (Energized)' : 'Open (Tripped/Off)'}
                          </span>
                        </div>
                        <button 
                          onClick={() => toggleBreaker(key as keyof typeof breakers)}
                          className={`w-12 h-6.5 rounded-full p-1 transition-all flex items-center ${
                            value ? "bg-green-600 justify-end" : "bg-zinc-800 justify-start"
                          }`}
                        >
                          <span className="w-4.5 h-4.5 rounded-full bg-white block shadow-md"></span>
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 bg-brand-blue/5 border border-brand-blue/20 rounded-lg flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-brand-blue-glow shrink-0 mt-0.5" />
                    <p className="text-[10px] text-zinc-500 leading-relaxed">
                      Toggling breakers on this simulation dynamically adjusts current flow (Amps), phase voltages, and cabinet cabinet temperature in real time.
                    </p>
                  </div>
                </div>

                {/* Right side: telemetry outputs (7 cols) */}
                <div className="lg:col-span-7 glass-panel p-6 rounded-xl space-y-6">
                  
                  <div className="border-b border-zinc-800 pb-3">
                    <h3 className="text-sm font-black text-white tracking-wider uppercase">Live Telemetry Readings</h3>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    
                    {/* Voltage L1 */}
                    <div className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-lg text-center space-y-1">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">Voltage L1</span>
                      <p className="text-lg font-extrabold font-mono text-brand-blue-glow">{telemetry.vL1} V</p>
                    </div>

                    {/* Voltage L2 */}
                    <div className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-lg text-center space-y-1">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">Voltage L2</span>
                      <p className="text-lg font-extrabold font-mono text-brand-blue-glow">{telemetry.vL2} V</p>
                    </div>

                    {/* Voltage L3 */}
                    <div className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-lg text-center space-y-1">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">Voltage L3</span>
                      <p className="text-lg font-extrabold font-mono text-brand-blue-glow">{telemetry.vL3} V</p>
                    </div>

                    {/* Frequency */}
                    <div className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-lg text-center space-y-1">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">Frequency</span>
                      <p className="text-lg font-extrabold font-mono text-zinc-400">{telemetry.hz} Hz</p>
                    </div>

                  </div>

                  {/* Amps & Temp Meters */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                    
                    {/* Amp Load */}
                    <div className="p-5 bg-zinc-950 border border-zinc-800 rounded-lg space-y-3">
                      <div className="flex justify-between items-center text-[10px] font-bold text-zinc-500 uppercase">
                        <span>Current Draw</span>
                        <span className="text-brand-amber font-mono">{telemetry.amps} A</span>
                      </div>
                      {/* Visual progress bar */}
                      <div className="h-2 w-full bg-zinc-900 rounded overflow-hidden">
                        <div 
                          className="h-full bg-brand-amber transition-all duration-1000"
                          style={{ width: `${Math.min(100, (telemetry.amps / 120) * 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Temp Meter */}
                    <div className="p-5 bg-zinc-950 border border-zinc-800 rounded-lg space-y-3">
                      <div className="flex justify-between items-center text-[10px] font-bold text-zinc-500 uppercase">
                        <span>Cabinet Temp</span>
                        <span className="text-brand-orange font-mono">{telemetry.temp} °C</span>
                      </div>
                      {/* Visual progress bar */}
                      <div className="h-2 w-full bg-zinc-900 rounded overflow-hidden">
                        <div 
                          className="h-full bg-brand-orange transition-all duration-1000"
                          style={{ width: `${Math.min(100, (telemetry.temp / 80) * 100)}%` }}
                        ></div>
                      </div>
                    </div>

                  </div>

                </div>

              </div>

            </div>
          )}

          {/* TAB 5: ORDERS */}
          {activeTab === "orders" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
              <div>
                <span className="text-[10px] font-bold text-brand-blue-glow tracking-widest uppercase">TRACKING CENTER</span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight mt-0.5">Order & Spec Tracking</h1>
              </div>

              {/* Orders table */}
              <div className="glass-panel rounded-xl overflow-hidden border border-white/5">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-zinc-950 border-b border-zinc-800 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                        <th className="p-4 sm:p-5">Specification ID</th>
                        <th className="p-4 sm:p-5">System Configuration</th>
                        <th className="p-4 sm:p-5">Target Service</th>
                        <th className="p-4 sm:p-5">Calculated Load</th>
                        <th className="p-4 sm:p-5">Created Date</th>
                        <th className="p-4 sm:p-5">Tracking Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/50 text-xs text-zinc-300">
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-10 text-center text-zinc-500">
                            <Package className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                            <p className="text-sm font-semibold text-zinc-400">No active specification orders found</p>
                            <p className="text-xs text-zinc-500 mt-1">Your dashboard is empty and ready. Submit a quote via the Intake Center tab to get started.</p>
                          </td>
                        </tr>
                      ) : (
                        orders.map(o => (
                          <tr key={o.id} className="hover:bg-white/[0.02] transition-colors">
                            <td className="p-4 sm:p-5 font-mono text-brand-blue-glow font-bold">{o.id}</td>
                            <td className="p-4 sm:p-5 font-semibold text-white">{o.name}</td>
                            <td className="p-4 sm:p-5">{o.service}</td>
                            <td className="p-4 sm:p-5 font-mono">{o.load}</td>
                            <td className="p-4 sm:p-5 font-mono">{o.date}</td>
                            <td className="p-4 sm:p-5">{getStatusBadge(o.status)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB: INTAKE CENTER */}
          {activeTab === "intake" && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease-out] max-w-3xl mx-auto">
              <div>
                <span className="text-[10px] font-bold text-brand-blue-glow tracking-widest uppercase">INTAKE CENTER</span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight mt-0.5">Request Engineering Specifications</h1>
                <p className="text-zinc-400 text-xs mt-1">
                  Submit site parameters and installation constraints. Upon submission, this request will be tracked live in your dashboard.
                </p>
              </div>

              <div className="glass-panel p-6 sm:p-8 rounded-xl bg-zinc-950/40">
                {modalFormSubmitted ? (
                  <div className="p-8 rounded-xl bg-brand-blue/10 border border-brand-blue/30 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-brand-blue/20 flex items-center justify-center text-brand-blue-glow mx-auto border border-brand-blue/30">
                      <CheckCircle className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-white">Project Specs Submitted</h3>
                    <p className="text-zinc-400 text-sm max-w-md mx-auto">
                      Success! Your specifications have been received and logged under your Order Tracking profile. Our engineering team is currently generating layout schematics.
                    </p>
                    <button 
                      onClick={() => { setModalFormSubmitted(false); setActiveTab("orders"); }}
                      className="px-6 py-2.5 rounded bg-brand-blue hover:bg-brand-blue/90 text-white text-xs font-bold transition-all"
                    >
                      View in Order Tracking
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleModalFormSubmit} className="space-y-4">
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Your Name</label>
                        <input 
                          type="text" 
                          required
                          value={modalFormData.name}
                          onChange={(e) => setModalFormData({...modalFormData, name: e.target.value})}
                          placeholder="e.g. Eng. Caleb Kamau"
                          className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Email Address</label>
                        <input 
                          type="email" 
                          required
                          value={modalFormData.email}
                          onChange={(e) => setModalFormData({...modalFormData, email: e.target.value})}
                          placeholder="e.g. kamau@company.co.ke"
                          className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Organization / Plant</label>
                        <input 
                          type="text" 
                          value={modalFormData.org}
                          onChange={(e) => setModalFormData({...modalFormData, org: e.target.value})}
                          placeholder="e.g. East Africa Breweries"
                          className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Target Service</label>
                        <select 
                          value={modalFormData.service}
                          onChange={(e) => setModalFormData({...modalFormData, service: e.target.value})}
                          className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                        >
                          <option>Backup Systems</option>
                          <option>Control Panels</option>
                          <option>Transformers & Substation</option>
                          <option>General Electrical Works</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Estimated Load (kW / kVA) <span className="text-zinc-600">(Optional)</span></label>
                      <input 
                        type="text" 
                        value={modalFormData.load}
                        onChange={(e) => setModalFormData({...modalFormData, load: e.target.value})}
                        placeholder="e.g. 45 kVA"
                        className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Project Details / Message</label>
                      <textarea 
                        rows={5}
                        required
                        value={modalFormData.msg}
                        onChange={(e) => setModalFormData({...modalFormData, msg: e.target.value})}
                        placeholder="Describe your site parameters, existing supply faults, or switchgear specifications..."
                        className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm resize-none"
                      ></textarea>
                    </div>

                    <button 
                      type="submit"
                      disabled={modalFormLoading}
                      className="w-full py-4 rounded-lg bg-brand-blue hover:bg-brand-blue/90 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed text-white font-extrabold text-xs tracking-widest uppercase transition-all shadow-[0_0_15px_rgba(0,102,255,0.2)] hover:shadow-[0_0_25px_rgba(0,102,255,0.4)] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {modalFormLoading ? (
                        <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
                      ) : (
                        <>
                          SUBMIT PROJECT SPECIFICATION
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                  </form>
                )}
              </div>

            </div>
          )}

        </main>
      </div>

      {/* FLOATING INTAKE CENTER MODAL (DASHBOARD VERSION) */}
      {isIntakeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]">
          <div className="glass-panel w-full max-w-2xl rounded-2xl p-6 sm:p-8 relative shadow-[0_0_50px_rgba(0,102,255,0.25)] border border-white/10 max-h-[90vh] overflow-y-auto">
            
            {/* Close Button */}
            <button 
              onClick={() => { setIsIntakeModalOpen(false); setModalFormSubmitted(false); }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer text-lg font-bold"
            >
              &times;
            </button>

            <div>
              <span className="text-[10px] font-black tracking-[0.3em] text-brand-blue-glow uppercase">INTAKE CENTER</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
                Request Engineering Specifications
              </h2>
              <p className="text-zinc-400 text-xs mt-1">
                Fill in your project details. Upon submission, this request will be tracked live in your dashboard.
              </p>
            </div>

            <div className="mt-6">
              {modalFormSubmitted ? (
                <div className="p-8 rounded-xl bg-brand-blue/10 border border-brand-blue/30 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-brand-blue/20 flex items-center justify-center text-brand-blue-glow mx-auto border border-brand-blue/30">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Project Specs Submitted</h3>
                  <p className="text-zinc-400 text-sm max-w-md mx-auto">
                    Success! Your specifications have been received and logged under your Order Tracking profile. Our engineering team is currently generating layout schematics.
                  </p>
                  <button 
                    onClick={() => { setIsIntakeModalOpen(false); setModalFormSubmitted(false); }}
                    className="px-6 py-2.5 rounded bg-brand-blue hover:bg-brand-blue/90 text-white text-xs font-bold transition-all"
                  >
                    View Active Tracking
                  </button>
                </div>
              ) : (
                <form onSubmit={handleModalFormSubmit} className="space-y-4">
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Your Name</label>
                      <input 
                        type="text" 
                        required
                        value={modalFormData.name}
                        onChange={(e) => setModalFormData({...modalFormData, name: e.target.value})}
                        placeholder="e.g. Eng. Caleb Kamau"
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Email Address</label>
                      <input 
                        type="email" 
                        required
                        value={modalFormData.email}
                        onChange={(e) => setModalFormData({...modalFormData, email: e.target.value})}
                        placeholder="e.g. kamau@company.co.ke"
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Organization / Plant</label>
                      <input 
                        type="text" 
                        value={modalFormData.org}
                        onChange={(e) => setModalFormData({...modalFormData, org: e.target.value})}
                        placeholder="e.g. East Africa Breweries"
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Target Service</label>
                      <select 
                        value={modalFormData.service}
                        onChange={(e) => setModalFormData({...modalFormData, service: e.target.value})}
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                      >
                        <option>Backup Systems</option>
                        <option>Control Panels</option>
                        <option>Transformers & Substation</option>
                        <option>General Electrical Works</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Estimated Load (kW / kVA) <span className="text-zinc-600">(Optional)</span></label>
                    <input 
                      type="text" 
                      value={modalFormData.load}
                      onChange={(e) => setModalFormData({...modalFormData, load: e.target.value})}
                      placeholder="e.g. 45 kVA"
                      className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Project Details / Message</label>
                    <textarea 
                      rows={4}
                      required
                      value={modalFormData.msg}
                      onChange={(e) => setModalFormData({...modalFormData, msg: e.target.value})}
                      placeholder="Describe your site parameters, switchgear requirements..."
                      className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm resize-none"
                    ></textarea>
                  </div>

                  <button 
                    type="submit"
                    disabled={modalFormLoading}
                    className="w-full py-3 rounded-lg bg-brand-blue hover:bg-brand-blue/90 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed text-white font-extrabold text-xs tracking-widest uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {modalFormLoading ? (
                      <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
                    ) : (
                      <>
                        SUBMIT PROJECT SPECIFICATION
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                </form>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
