"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Home, 
  Zap, 
  Calculator, 
  FileText, 
  User 
} from "lucide-react";

export function MobileTaskbar() {
  const pathname = usePathname();

  // Hide on admin routes to prevent overlapping with admin layout
  if (pathname.startsWith("/admin")) {
    return null;
  }

  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "Services", href: "/#services", icon: Zap },
    { label: "Estimator", href: "/#calculator", icon: Calculator },
    { label: "Quote", href: "/quote", icon: FileText },
    { label: "Account", href: "/dashboard", icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-zinc-950/90 backdrop-blur-xl border-t border-zinc-800/80 px-2 py-1.5 pb-safe shadow-[0_-10px_25px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href) && !item.href.includes("#"));

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-200 ${
                isActive 
                  ? "text-brand-blue-glow font-bold scale-105" 
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? "text-brand-blue-glow" : "text-zinc-400"}`} />
              <span className="text-[10px] tracking-tight mt-0.5 font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
