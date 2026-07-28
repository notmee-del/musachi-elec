import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function AccessDenied() {
  return (
    <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-6">
      <div className="glass-panel max-w-md w-full p-8 rounded-2xl border border-red-500/30 text-center space-y-5 shadow-[0_0_50px_rgba(255,0,0,0.15)]">
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500 mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div>
          <span className="text-[10px] font-black tracking-widest text-red-400 uppercase">ACCESS RESTRICTED</span>
          <h1 className="text-2xl font-extrabold text-white mt-1">Administrator Authorization Required</h1>
          <p className="text-zinc-400 text-xs mt-2 leading-relaxed">
            Your account does not have administrator privileges for Musachi Electricity. Only authorized accounts (<code className="text-amber-400 font-mono">hmwagwi47@gmail.com</code>, <code className="text-amber-400 font-mono">jaksoffi22@gmail.com</code>) may access <code className="text-zinc-300 font-mono">/admin</code> routes.
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/dashboard"
            className="w-full py-3 rounded-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-extrabold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-brand-blue/20"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to User Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
