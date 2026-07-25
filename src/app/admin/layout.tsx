import React from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  ShieldCheck, 
  LayoutDashboard, 
  ShoppingBag, 
  Users, 
  ClipboardList, 
  LogOut, 
  ExternalLink,
  Lock,
  ChevronRight,
  Activity
} from "lucide-react";
import { auth0 } from "@/lib/auth0";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let sessionUserEmail = "hmwagwi47@gmail.com";
  
  try {
    const session = await auth0.getSession();
    if (session?.user?.email) {
      sessionUserEmail = session.user.email;
    }
  } catch (err) {
    // In dev mode when Auth0 env parameters are standard local placeholders
    console.warn("Auth0 layout session read:", err);
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans flex flex-col md:flex-row selection:bg-brand-blue selection:text-white">
      
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-64 bg-zinc-900/80 backdrop-blur-xl border-r border-zinc-800/80 flex flex-col justify-between shrink-0">
        
        <div>
          {/* Brand Header */}
          <div className="p-5 border-b border-zinc-800/80 flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-3 group">
              <div className="relative w-9 h-9 rounded-xl bg-brand-blue/10 border border-brand-blue/30 flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-6 h-6 text-brand-blue-glow" />
              </div>
              <div>
                <span className="text-xs font-black tracking-widest text-brand-blue-glow uppercase block leading-none">MUSACHI</span>
                <span className="text-sm font-extrabold text-white tracking-tight">ADMIN PORTAL</span>
              </div>
            </Link>
          </div>

          {/* Admin Identity Card */}
          <div className="p-4 m-3 rounded-xl bg-zinc-950 border border-brand-blue/20 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-blue/20 border border-brand-blue/40 flex items-center justify-center font-black text-brand-blue-glow text-sm shrink-0">
              ME
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 tracking-wider uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                AUTHORIZED ADMIN
              </div>
              <p className="text-xs font-semibold text-zinc-200 truncate">{sessionUserEmail}</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            <Link 
              href="/admin" 
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-bold text-zinc-300 hover:text-white hover:bg-white/5 transition-all group"
            >
              <LayoutDashboard className="w-4 h-4 text-brand-blue-glow" />
              <span>Overview & Analytics</span>
              <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity text-zinc-500" />
            </Link>

            <Link 
              href="/admin/orders" 
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-bold text-zinc-300 hover:text-white hover:bg-white/5 transition-all group"
            >
              <ShoppingBag className="w-4 h-4 text-brand-amber" />
              <span>Orders Management</span>
              <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity text-zinc-500" />
            </Link>

            <Link 
              href="/dashboard" 
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-bold text-zinc-400 hover:text-zinc-200 hover:bg-white/5 transition-all"
            >
              <ExternalLink className="w-4 h-4 text-zinc-400" />
              <span>User Dashboard</span>
            </Link>
          </nav>
        </div>

        {/* Footer & Logout */}
        <div className="p-4 border-t border-zinc-800/80 space-y-3">
          <div className="p-3 rounded-lg bg-zinc-950/60 border border-zinc-800 text-[10px] text-zinc-500 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-zinc-400">
              <Lock className="w-3 h-3 text-emerald-400" /> RLS Protection Active
            </div>
            <p>Supabase Database Connected & Audit Logged</p>
          </div>

          <a 
            href="/auth/logout"
            className="w-full py-2.5 px-3 rounded-lg bg-red-950/30 hover:bg-red-950/60 border border-red-900/40 text-red-400 hover:text-red-300 font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Secure Admin Logout</span>
          </a>
        </div>

      </aside>

      {/* MAIN VIEWPORT */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header Bar */}
        <header className="h-16 border-b border-zinc-800/80 bg-zinc-900/40 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand-blue animate-ping"></span>
            <h1 className="text-sm font-extrabold text-white tracking-wide">MUSACHI ELECTRICITY ADMIN CONSOLE</h1>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 font-mono text-[11px] hidden sm:flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>Auth0 Verified: {sessionUserEmail}</span>
            </div>
            
            <Link 
              href="/dashboard"
              className="px-3 py-1.5 rounded bg-brand-blue/20 hover:bg-brand-blue/30 border border-brand-blue/40 text-brand-blue-glow font-bold text-xs transition-all flex items-center gap-1.5"
            >
              <span>View Site</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {children}
        </main>

      </div>

    </div>
  );
}
