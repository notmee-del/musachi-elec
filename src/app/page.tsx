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
  MapPin, 
  Phone, 
  Mail, 
  ArrowRight, 
  Calculator, 
  Clock, 
  Sliders,
  Award,
  Sparkles,
  ChevronRight,
  Server,
  User
} from "lucide-react";
import { createQuoteRequest, syncUserToSupabase, isAdminEmail } from "@/lib/supabase";

// Definitions for the Load Calculator
interface Appliance {
  id: string;
  name: string;
  wattage: number; // in Watts
  count: number;
}

interface CalculatorCategory {
  title: string;
  appliances: Appliance[];
}

export default function Home() {
  // Navigation active link
  const [activeSec, setActiveSec] = useState("hero");

  // Load Estimator State
  const [activeCategory, setActiveCategory] = useState<"residential" | "corporate" | "industrial">("residential");
  
  const [residentialAppliances, setResidentialAppliances] = useState<Appliance[]>([
    { id: "led-lights", name: "LED Lights (10W)", wattage: 10, count: 15 },
    { id: "tv", name: "TV & Media Console", wattage: 150, count: 1 },
    { id: "fridge", name: "Refrigerator/Freezer", wattage: 300, count: 1 },
    { id: "microwave", name: "Microwave Oven", wattage: 1200, count: 0 },
    { id: "ac", name: "Air Conditioner (Split)", wattage: 1800, count: 0 },
    { id: "pump", name: "Water Pump (1HP)", wattage: 746, count: 0 },
  ]);

  const [corporateAppliances, setCorporateAppliances] = useState<Appliance[]>([
    { id: "workstation", name: "Workstations/Laptops", wattage: 120, count: 25 },
    { id: "server", name: "Server Rack (Standard)", wattage: 1500, count: 2 },
    { id: "office-ac", name: "Office HVAC (Central)", wattage: 4500, count: 2 },
    { id: "office-lights", name: "Office Area Lighting", wattage: 400, count: 5 },
    { id: "copier", name: "Printers/Copiers", wattage: 800, count: 2 },
  ]);

  const [industrialAppliances, setIndustrialAppliances] = useState<Appliance[]>([
    { id: "small-motor", name: "Induction Motors (3kW)", wattage: 3000, count: 3 },
    { id: "conveyor", name: "Conveyor Systems (5kW)", wattage: 5000, count: 1 },
    { id: "cnc", name: "CNC Machine Unit (12kW)", wattage: 12000, count: 0 },
    { id: "air-comp", name: "Industrial Air Compressor", wattage: 7500, count: 1 },
    { id: "ind-hvac", name: "Plant Ventilation (15kW)", wattage: 15000, count: 0 },
  ]);

  // Current calculated load
  const [totalLoadKw, setTotalLoadKw] = useState(0);

  // Control Panel Explorer State
  const [selectedPanelPart, setSelectedPanelPart] = useState("mccb");

  // Contact Form State
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    org: "",
    service: "Backup Systems",
    load: "",
    msg: ""
  });

  const [isIntakeModalOpen, setIsIntakeModalOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Check Auth0 session status
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/auth/profile");
        if (res.ok) {
          const profile = await res.json();
          if (profile && profile.email) {
            setIsAuthenticated(true);
            setUserEmail(profile.email);
            syncUserToSupabase(profile).catch(e => console.warn("Homepage user sync notice:", e));
          } else {
            setIsAuthenticated(false);
          }
        } else {
          setIsAuthenticated(false);
        }
      } catch {
        setIsAuthenticated(false);
      }
    }
    checkAuth();
  }, []);

  // Calculate load whenever items change
  useEffect(() => {
    let sum = 0;
    const list = 
      activeCategory === "residential" ? residentialAppliances :
      activeCategory === "corporate" ? corporateAppliances :
      industrialAppliances;
    
    list.forEach(item => {
      sum += item.wattage * item.count;
    });

    setTotalLoadKw(parseFloat((sum / 1000).toFixed(2)));
  }, [activeCategory, residentialAppliances, corporateAppliances, industrialAppliances]);

  // Update Appliance Count
  const updateCount = (id: string, delta: number) => {
    const updateFn = (prev: Appliance[]) => 
      prev.map(item => item.id === id ? { ...item, count: Math.max(0, item.count + delta) } : item);

    if (activeCategory === "residential") setResidentialAppliances(updateFn);
    else if (activeCategory === "corporate") setCorporateAppliances(updateFn);
    else setIndustrialAppliances(updateFn);
  };

  // Recommendations based on load
  const getRecommendation = () => {
    if (totalLoadKw === 0) return { title: "No Equipment Selected", desc: "Select appliances above to calculate power demands.", spec: "" };
    
    if (activeCategory === "residential") {
      if (totalLoadKw < 3) {
        return {
          title: "Musachi Smart Solar-UPS Hybrid (3kVA)",
          desc: "Ideal for light residential backup. Powering LED lights, TV, routers, and refrigerator during grid outages.",
          spec: "3kVA Hybrid Inverter + 5kWh LiFePO4 Lithium Battery Storage + 2.4kWp Solar Arrays"
        };
      } else if (totalLoadKw < 8) {
        return {
          title: "Musachi Premium Home Power-Hub (8kVA)",
          desc: "Perfect for medium residential backup. Powers lighting, refrigerators, microwave, and small water pumps.",
          spec: "8kVA Solar Hybrid System + 10kWh Lithium Battery Backup + 6.4kWp Solar Panels"
        };
      } else {
        return {
          title: "Musachi Elite Estate Generator-Solar Sync (15kVA)",
          desc: "For large homes with heavy HVAC loads, large water pumps, and electric gates.",
          spec: "15kVA Diesel Generator + 10kVA Hybrid UPS System + 15kWh Smart Battery Bank"
        };
      }
    } else if (activeCategory === "corporate") {
      if (totalLoadKw < 15) {
        return {
          title: "Musachi Business Continuity UPS (20kVA)",
          desc: "Provides instant online UPS switchover for server racks, laptops, and networking gear to prevent data loss.",
          spec: "20kVA Online Double-Conversion UPS + 30kWh Lead-Acid/Lithium battery cabinet"
        };
      } else if (totalLoadKw < 50) {
        return {
          title: "Musachi Enterprise Generator-UPS Combo (65kVA)",
          desc: "Commercial-grade generator paired with a central UPS system to maintain seamless office HVAC and workstation operations.",
          spec: "65kVA Silent Diesel Generator + 30kVA Central Smart UPS + Automated Transfer Switch (ATS)"
        };
      } else {
        return {
          title: "Musachi Substation-Scale Backup Solution (150kVA+)",
          desc: "Custom corporate infrastructure to power entire office complexes, data centers, or institutional buildings.",
          spec: "150kVA+ Synchronized Twin Generators + 80kVA Double-Conversion Central UPS + Power Factor Correction Panel"
        };
      }
    } else {
      // Industrial
      if (totalLoadKw < 30) {
        return {
          title: "Musachi Industrial Power Panel & UPS (45kVA)",
          desc: "Keeps critical production lines, induction motors, and factory control PLCs online during voltage sags.",
          spec: "45kVA Heavy-Duty UPS with isolation transformer + 100A ATS Panel"
        };
      } else if (totalLoadKw < 100) {
        return {
          title: "Musachi Smart-Grid Factory Backup (125kVA)",
          desc: "Heavy industrial generator set configured with soft-starters to handle induction motor starting currents.",
          spec: "125kVA Industrial Generator + Variable Frequency Drives (VFD) + Auto-Synchronizing Switchboard"
        };
      } else {
        return {
          title: "Musachi Megawatt-Class Industrial Backup",
          desc: "Custom high-voltage substation integration, custom transformer installations, and automated synchronizing panels.",
          spec: "500kVA+ Containerized Diesel Generator Set + Custom Medium-Voltage Switchgear + Active Harmonic Filter"
        };
      }
    }
  };

  const recommendation = getRecommendation();

  // Apply load estimation to contact form
  const applyLoadToQuote = () => {
    setFormData(prev => ({
      ...prev,
      load: `${totalLoadKw} kW (${activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1)} Mode)`
    }));
    
    // Smooth scroll to contact
    const contactSection = document.getElementById("contact");
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Submit quote request
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);

    if (!isAuthenticated) {
      // Unauthenticated flow: preserve draft payload in localStorage and redirect to Auth0 login
      const draftPayload = {
        fullName: formData.name || "Customer",
        companyName: formData.org || "",
        email: formData.email || "",
        phone: "+254 700 000 000",
        projectType: formData.service || "Backup Systems",
        projectDescription: formData.msg || "General quote request from homepage intake modal.",
        budget: formData.load ? `${formData.load}` : "",
        preferredTimeline: "1-2 Weeks",
        additionalNotes: "Submitted via Homepage Intake Modal"
      };

      localStorage.setItem("musachi_quote_draft", JSON.stringify(draftPayload));
      localStorage.setItem("musachi_quote_pending_submission", "true");
      window.location.href = "/auth/login?returnTo=/dashboard";
      return;
    }

    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: formData.name || "Customer",
          company_name: formData.org || undefined,
          email: formData.email || userEmail || "",
          phone: "+254 700 000 000",
          project_type: formData.service || "Backup Systems",
          project_description: formData.msg || "General quote request from homepage modal.",
          budget: formData.load ? `${formData.load} load` : undefined,
          preferred_timeline: "1-2 Weeks"
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to submit quote.");
      }
    } catch (err: any) {
      console.error("Homepage quote submit error:", err);
      alert(err.message || "Failed to submit quote. Please try again.");
    }
    setFormLoading(false);
    setFormSubmitted(true);
  };

  // Control Panel Parts data
  const panelParts: Record<string, { title: string; function: string; standard: string; details: string }> = {
    mccb: {
      title: "Molded Case Circuit Breaker (MCCB)",
      function: "Main Overcurrent & Short-Circuit Protection",
      standard: "IEC 60947-2 Compliant",
      details: "Acts as the gatekeeper of the control panel, instantly disconnecting power in case of massive electrical faults to protect downstream automation electronics."
    },
    plc: {
      title: "Programmable Logic Controller (PLC)",
      function: "Industrial Automation & Smart Logic Hub",
      standard: "Siemens/Schneider Industrial Grade",
      details: "The brain of the system. Musachi engineers program these to run automated factory sequences, monitor safety inputs, and communicate grid data in real time."
    },
    contactors: {
      title: "Magnetic Contactors & Overload Relays",
      function: "Heavy Motor Switching & Thermal Safety",
      standard: "AC-3 Duty Cycle Rated",
      details: "Used to frequently switch heavy electrical motors. Combined with thermal overload relays, they ensure motors don't overheat under continuous load."
    },
    spd: {
      title: "Surge Protective Device (SPD)",
      function: "Lightning & Voltage Transient Protection",
      standard: "Type 2 SPD, EN 61643-11 Standard",
      details: "Diverts high-voltage surges (like lightning strikes on local lines) safely to the grounding grid, shielding fragile PLC microprocessors from frying."
    },
    terminals: {
      title: "High-Density Terminal Blocks",
      function: "Neat Control & Power Distribution Wiring",
      standard: "DIN Rail Mounted, Color Coded",
      details: "Features clean, labeled, and ferruled wiring connections. Colored according to strict phase and safety codes, enabling rapid servicing and troubleshooting."
    }
  };

  // Listen to scroll to highlight active navigation link
  useEffect(() => {
    const handleScroll = () => {
      const sections = ["hero", "about", "services", "calculator", "technology", "why-us", "contact"];
      const scrollPos = window.scrollY + 200;

      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const offsetTop = el.offsetTop;
          const offsetHeight = el.offsetHeight;
          if (scrollPos >= offsetTop && scrollPos < offsetTop + offsetHeight) {
            setActiveSec(section);
            break;
          }
        }
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground relative font-sans selection:bg-brand-blue selection:text-white">
      {/* Visual Tech Grid Backdrop */}
      <div className="tech-grid absolute inset-0 opacity-[0.8] pointer-events-none z-0"></div>
      <div className="tech-grid-glow"></div>

      {/* HEADER / NAVIGATION */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-white/5 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Logo Brand Emblem - Horizontal Layout */}
          <a href="#hero" className="flex items-center gap-3 group focus:outline-none">
            <div className="relative w-12 h-12 transition-transform duration-300 group-hover:scale-105">
              <Image 
                src="/logo.svg" 
                alt="Musachi Electricity Logo" 
                fill
                priority
                className="object-contain" 
              />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-wider text-white leading-tight font-sans">
                MUSACHI
              </span>
              <span className="text-[10px] font-bold tracking-[0.25em] text-brand-blue-glow uppercase leading-none">
                ELECTRICAL
              </span>
            </div>
          </a>

          {/* Desktop Nav Items */}
          <nav className="hidden md:flex items-center gap-8">
            <a 
              href="#about" 
              className={`text-sm font-medium tracking-wide transition-colors ${
                activeSec === "about" ? "text-brand-blue-glow font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              Overview
            </a>
            <a 
              href="#services" 
              className={`text-sm font-medium tracking-wide transition-colors ${
                activeSec === "services" ? "text-brand-blue-glow font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              Services
            </a>
            <a 
              href="#calculator" 
              className={`text-sm font-medium tracking-wide transition-colors ${
                activeSec === "calculator" ? "text-brand-blue-glow font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              Load Estimator
            </a>
            <a 
              href="#technology" 
              className={`text-sm font-medium tracking-wide transition-colors ${
                activeSec === "technology" ? "text-brand-blue-glow font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              Technology
            </a>
            <a 
              href="#why-us" 
              className={`text-sm font-medium tracking-wide transition-colors ${
                activeSec === "why-us" ? "text-brand-blue-glow font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              Why Choose Us
            </a>
            {isAuthenticated ? (
              <a 
                href={isAdminEmail(userEmail) ? "/admin" : "/dashboard"} 
                className="text-sm font-semibold tracking-wide text-brand-blue-glow hover:text-white transition-colors"
              >
                {isAdminEmail(userEmail) ? "Admin Dashboard" : "Dashboard"}
              </a>
            ) : (
              <a 
                href="/auth/login" 
                className="text-sm font-semibold tracking-wide text-brand-blue-glow hover:text-white transition-colors"
              >
                Get Started
              </a>
            )}
          </nav>

          {/* CTA Header Action */}
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <a 
                href={isAdminEmail(userEmail) ? "/admin" : "/dashboard"} 
                className="relative hidden lg:inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-xs font-bold tracking-wider text-white border border-brand-blue/40 bg-brand-blue/10 hover:bg-brand-blue transition-all duration-200 active:scale-95 flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 text-brand-blue-glow" />
                <span>{isAdminEmail(userEmail) ? "ADMIN PORTAL" : "DASHBOARD"}</span>
              </a>
            ) : (
              <a 
                href="/auth/login" 
                className="relative hidden lg:inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-xs font-bold tracking-wider text-white border border-brand-blue/40 bg-brand-blue/10 hover:bg-brand-blue transition-all duration-200 active:scale-95 flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 text-brand-blue-glow" />
                <span>GET STARTED</span>
              </a>
            )}
            <a 
              href="#contact" 
              className="relative hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-xs font-bold tracking-wider text-black bg-brand-amber hover:bg-brand-amber/90 transition-all duration-200 overflow-hidden shadow-[0_0_15px_rgba(255,159,10,0.3)] hover:shadow-[0_0_25px_rgba(255,159,10,0.5)] active:scale-95"
            >
              REQUEST QUOTE
            </a>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section id="hero" className="relative min-h-screen flex items-center justify-center pt-24 pb-16 overflow-hidden">
        {/* Cinematic Backdrop Image */}
        <div className="absolute inset-0 z-0">
          <Image 
            src="/images/hero-industrial.png" 
            alt="Futuristic Electrical Substation" 
            fill 
            priority
            className="object-cover object-center opacity-30 select-none pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent"></div>
        </div>

        {/* Floating Circuit Paths Animated Overlays */}
        <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none z-10" xmlns="http://www.w3.org/2000/svg">
          <path d="M-100,200 L300,200 L400,300 L900,300 L1000,400 L1600,400" fill="none" stroke="#00d2ff" strokeWidth="2" className="circuit-path" />
          <path d="M200,-100 L200,400 L300,500 L800,500 L900,600 L900,1200" fill="none" stroke="#ff9f0a" strokeWidth="2" className="circuit-path" style={{ animationDelay: '1s' }} />
        </svg>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 text-center md:text-left flex flex-col md:flex-row items-center gap-12 mt-8">
          <div className="flex-1 space-y-6">
            
            {/* Tagline */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-brand-blue/30 bg-brand-blue/10 text-brand-blue-glow text-xs font-semibold tracking-wider uppercase animate-pulse-slow">
              <Sparkles className="w-3.5 h-3.5" />
              Powering Progress with Precision
            </div>

            {/* Heavy Futuristic Heading */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] text-white">
              SPECIALIST <br className="hidden sm:inline" />
              <span className="metallic-text-blue">ELECTRICAL</span> <br />
              ENGINEERING
            </h1>

            {/* Paragraph description */}
            <p className="max-w-xl mx-auto md:mx-0 text-base sm:text-lg text-zinc-400 leading-relaxed">
              Musachi Electrical is East Africa’s trusted engineering contractor, specialized in complex <strong>Control Panels</strong>, robust <strong>Power Backup Systems</strong>, <strong>Transformers</strong>, and safety-compliant industrial works. 
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4 pt-4">
              <a 
                href="#calculator" 
                className="w-full sm:w-auto px-8 py-4 rounded-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-bold tracking-wide transition-all shadow-[0_0_20px_rgba(0,102,255,0.4)] hover:shadow-[0_0_35px_rgba(0,102,255,0.6)] flex items-center justify-center gap-2 group active:scale-95"
              >
                <Calculator className="w-5 h-5" />
                ESTIMATE LOAD
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>
              <a 
                href="#services" 
                className="w-full sm:w-auto px-8 py-4 rounded-lg bg-zinc-900 border border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800 text-white font-bold tracking-wide transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                OUR SERVICES
              </a>
            </div>

          </div>

          {/* Interactive Logo Hero Shield Container */}
          <div className="flex-1 flex justify-center items-center z-10 relative">
            <div className="relative w-72 h-72 sm:w-[400px] sm:h-[400px] flex items-center justify-center">
              
              {/* Spinning tech orbits */}
              <div className="absolute inset-0 rounded-full border border-dashed border-brand-blue/20 animate-[spin_40s_linear_infinite]"></div>
              <div className="absolute inset-4 rounded-full border border-dashed border-brand-amber/25 animate-[spin_20s_linear_infinite_reverse]"></div>
              
              {/* Outer hexagon neon outline */}
              <div className="absolute inset-10 bg-radial from-brand-blue/10 to-transparent blur-3xl rounded-full"></div>

              {/* Main SVG Logo Emblem display */}
              <div className="w-52 h-52 sm:w-72 sm:h-72 relative animate-[pulse_6s_ease-in-out_infinite] hover:scale-105 transition-transform duration-300">
                <Image 
                  src="/logo.svg" 
                  alt="Musachi Electrical Shield logo" 
                  fill
                  className="object-contain filter drop-shadow-[0_0_30px_rgba(0,102,255,0.25)]" 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-1.5 opacity-50 hover:opacity-100 transition-opacity">
          <span className="text-[10px] tracking-[0.3em] font-bold text-zinc-400 uppercase">Scroll to Explore</span>
          <div className="w-1.5 h-6 rounded-full bg-zinc-800 flex justify-center p-0.5 border border-zinc-700">
            <div className="w-1 h-1.5 rounded-full bg-brand-blue-glow animate-[bounce_1.5s_infinite]"></div>
          </div>
        </div>
      </section>

      {/* METRICS & OVERVIEW */}
      <section id="about" className="py-24 relative bg-brand-dark/40 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center p-6 glass-panel rounded-xl">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2 font-mono">
                <span className="metallic-text-blue">99.99%</span>
              </div>
              <p className="text-xs font-bold text-zinc-500 tracking-wider uppercase">Backup Power Uptime</p>
            </div>
            
            <div className="text-center p-6 glass-panel rounded-xl">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2 font-mono">
                <span className="metallic-text-amber">150+</span>
              </div>
              <p className="text-xs font-bold text-zinc-500 tracking-wider uppercase">Industrial Sites Served</p>
            </div>

            <div className="text-center p-6 glass-panel rounded-xl">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2 font-mono">
                <span className="metallic-text-blue">24/7</span>
              </div>
              <p className="text-xs font-bold text-zinc-500 tracking-wider uppercase">Rapid Support Dispatch</p>
            </div>

            <div className="text-center p-6 glass-panel rounded-xl">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2 font-mono text-white">
                EAST AFRICA
              </div>
              <p className="text-xs font-bold text-zinc-500 tracking-wider uppercase">Nairobi, Kenya & Region</p>
            </div>
          </div>

          <div className="mt-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Engineering Regional Electrical Progress
              </h2>
              <p className="text-zinc-400 leading-relaxed text-base">
                Musachi Electrical Sales & Services is a premier Nairobi-based company providing elite industrial electrical and electronic solutions across Kenya and East Africa. We specialize in system installations, equipment supply, diagnostic maintenance, and energy-efficient designs.
              </p>
              <div className="space-y-4 pt-2">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-lg bg-brand-blue/10 border border-brand-blue/30 flex items-center justify-center text-brand-blue-glow shrink-0">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-sm">MISSION</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed mt-1">
                      To deliver high-quality electrical services through strict professionalism, unparalleled technical expertise, and custom customer-focused solutions.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-lg bg-brand-amber/10 border border-brand-amber/30 flex items-center justify-center text-brand-amber shrink-0">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-sm">VISION</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed mt-1">
                      To be the leading provider of reliable, innovative, and smart-grid-ready electrical engineering solutions across East Africa.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Vision and Mission Side Collage */}
            <div className="relative h-96 rounded-xl overflow-hidden glass-panel">
              <Image 
                src="/images/general-works.png" 
                alt="Musachi Engineer Wiring Panel" 
                fill
                className="object-cover object-center filter grayscale brightness-90 contrast-125 hover:grayscale-0 transition-all duration-700" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent"></div>
              <div className="absolute bottom-6 left-6 right-6">
                <div className="flex items-center gap-3">
                  <span className="h-px bg-brand-blue-glow flex-1"></span>
                  <span className="text-xs tracking-[0.25em] font-black text-brand-blue-glow uppercase">Precision Operations</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* SERVICES SHOWCASE */}
      <section id="services" className="py-24 relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <span className="text-xs font-black tracking-[0.3em] text-brand-blue-glow uppercase">COMPREHENSIVE CAPABILITIES</span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Our Specialist Services
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            Engineered systems designed to meet international standards (IEC/EN) for factories, corporate infrastructure, and modern homes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Card 1: Backup Systems */}
          <div className="glass-panel glass-panel-hover rounded-2xl overflow-hidden flex flex-col group">
            <div className="relative h-64 w-full">
              <Image 
                src="/images/power-backup.png" 
                alt="Power Backup Systems Generators UPS" 
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
              <div className="absolute top-4 right-4 bg-brand-amber text-black text-[10px] font-black px-3 py-1.5 rounded tracking-widest uppercase">
                CRITICAL POWER
              </div>
            </div>
            <div className="p-8 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Zap className="w-6 h-6 text-brand-amber" />
                  <h3 className="text-xl font-bold text-white tracking-wide">Power Backup Systems</h3>
                </div>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Engineered standby diesel generators, online double-conversion UPS clusters, and commercial hybrid solar systems to insulate operations from outages.
                </p>
                <ul className="text-xs text-zinc-500 space-y-2 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Automatic Transfer Switch (ATS) engineering</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Industrial UPS battery pack commissioning</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Hybrid Solar PV battery storage sync</li>
                </ul>
              </div>
              <a href="#calculator" className="pt-4 inline-flex items-center text-xs font-black tracking-wider text-brand-amber hover:text-white transition-colors gap-2">
                ESTIMATE BACKUP SYSTEM <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Card 2: Control Panels */}
          <div className="glass-panel glass-panel-hover rounded-2xl overflow-hidden flex flex-col group">
            <div className="relative h-64 w-full">
              <Image 
                src="/images/control-panels.png" 
                alt="Custom Industrial Control Panels" 
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
              <div className="absolute top-4 right-4 bg-brand-blue text-white text-[10px] font-black px-3 py-1.5 rounded tracking-widest uppercase">
                AUTOMATION
              </div>
            </div>
            <div className="p-8 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Cpu className="w-6 h-6 text-brand-blue-glow" />
                  <h3 className="text-xl font-bold text-white tracking-wide">Control Panels & Automation</h3>
                </div>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Design, wiring, programming, and installation of custom industrial switchboards, PLC motor control centers (MCC), and smart-grid power panels.
                </p>
                <ul className="text-xs text-zinc-500 space-y-2 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Siemens, Schneider, and ABB PLC integration</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Customized Motor Control Centers (MCC)</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Auto-Mains Failure (AMF) and synchronizing systems</li>
                </ul>
              </div>
              <a href="#technology" className="pt-4 inline-flex items-center text-xs font-black tracking-wider text-brand-blue-glow hover:text-white transition-colors gap-2">
                EXPLORE TECHNICAL SPECS <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Card 3: Transformers */}
          <div className="glass-panel glass-panel-hover rounded-2xl overflow-hidden flex flex-col group">
            <div className="relative h-64 w-full">
              <Image 
                src="/images/transformers.png" 
                alt="Substation Transformer Installations" 
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
              <div className="absolute top-4 right-4 bg-brand-blue-glow text-black text-[10px] font-black px-3 py-1.5 rounded tracking-widest uppercase">
                DISTRIBUTION
              </div>
            </div>
            <div className="p-8 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Layers className="w-6 h-6 text-brand-blue-glow" />
                  <h3 className="text-xl font-bold text-white tracking-wide">Substation & Transformers</h3>
                </div>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Medium-voltage installation, substation commissioning, oil testing, and preventive servicing for transformers and distribution switchgear.
                </p>
                <ul className="text-xs text-zinc-500 space-y-2 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> HV/MV transformer mounting and cabling</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Dissolved Gas Analysis (DGA) and filtration</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Ring Main Units (RMU) and switchgear assembly</li>
                </ul>
              </div>
              <button 
                onClick={() => { setFormData(prev => ({ ...prev, service: "Transformers & Substation" })); setIsIntakeModalOpen(true); }}
                className="pt-4 inline-flex items-center text-xs font-black tracking-wider text-brand-blue-glow hover:text-white transition-colors gap-2 cursor-pointer text-left focus:outline-none"
              >
                DISCUSS INFRASTRUCTURE <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Card 4: General Electrical Works */}
          <div className="glass-panel glass-panel-hover rounded-2xl overflow-hidden flex flex-col group">
            <div className="relative h-64 w-full">
              <Image 
                src="/images/general-works.png" 
                alt="General Industrial Wiring and Testing" 
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
              <div className="absolute top-4 right-4 bg-zinc-800 text-zinc-300 text-[10px] font-black px-3 py-1.5 rounded tracking-widest uppercase">
                MAINTENANCE
              </div>
            </div>
            <div className="p-8 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Wrench className="w-6 h-6 text-brand-silver" />
                  <h3 className="text-xl font-bold text-white tracking-wide">General Electrical Works</h3>
                </div>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  Residential, commercial, and industrial wiring compliant with EPRA/energy regulations. We perform motor rewinding, energy audits, and reactive repairs.
                </p>
                <ul className="text-xs text-zinc-500 space-y-2 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Thermal imaging of distribution boards</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Power Factor Correction (PFC) installation</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-brand-blue-glow" /> Compliance checks & safety certification</li>
                </ul>
              </div>
              <button 
                onClick={() => { setFormData(prev => ({ ...prev, service: "General Electrical Works" })); setIsIntakeModalOpen(true); }}
                className="pt-4 inline-flex items-center text-xs font-black tracking-wider text-brand-silver hover:text-white transition-colors gap-2 cursor-pointer text-left focus:outline-none"
              >
                SCHEDULE INSPECTION <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

        {/* Centered Modal Trigger Button */}
        <div className="flex justify-center mt-12 animate-pulse-slow">
          <button 
            onClick={() => { setFormData(prev => ({ ...prev, service: "Backup Systems" })); setIsIntakeModalOpen(true); }}
            className="px-8 py-4 rounded-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-extrabold text-xs tracking-widest uppercase transition-all shadow-[0_0_20px_rgba(0,102,255,0.3)] hover:shadow-[0_0_35px_rgba(0,102,255,0.5)] flex items-center justify-center gap-2 group cursor-pointer active:scale-95"
          >
            Open Quote Intake Center
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* INTERACTIVE POWER ESTIMATOR & LOAD CALCULATOR */}
      <section id="calculator" className="py-24 bg-brand-dark/30 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <span className="text-xs font-black tracking-[0.3em] text-brand-amber uppercase">ENGINEERING TOOL</span>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              Interactive System Load Estimator
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base">
              Calculate your critical power draw. Our calculator translates your equipment requirements into a tailored backup recommendation.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Input Categories and Appliances (7 cols) */}
            <div className="lg:col-span-7 glass-panel p-6 sm:p-8 rounded-2xl space-y-6">
              
              {/* Category selector tabs */}
              <div className="grid grid-cols-3 gap-2 bg-zinc-950 p-1.5 rounded-lg border border-zinc-800">
                <button 
                  onClick={() => setActiveCategory("residential")}
                  className={`py-2 px-3 rounded font-bold text-xs tracking-wider uppercase transition-all ${
                    activeCategory === "residential" ? "bg-brand-blue text-white shadow-md" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Residential
                </button>
                <button 
                  onClick={() => setActiveCategory("corporate")}
                  className={`py-2 px-3 rounded font-bold text-xs tracking-wider uppercase transition-all ${
                    activeCategory === "corporate" ? "bg-brand-blue text-white shadow-md" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Corporate
                </button>
                <button 
                  onClick={() => setActiveCategory("industrial")}
                  className={`py-2 px-3 rounded font-bold text-xs tracking-wider uppercase transition-all ${
                    activeCategory === "industrial" ? "bg-brand-blue text-white shadow-md" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Industrial
                </button>
              </div>

              {/* Appliances list */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-300 tracking-wider uppercase border-b border-zinc-800 pb-2">
                  Configure Your Electrical Loads
                </h3>

                {(activeCategory === "residential" ? residentialAppliances :
                  activeCategory === "corporate" ? corporateAppliances :
                  industrialAppliances).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700/60 transition-colors">
                    <div>
                      <h4 className="text-white text-sm font-semibold">{item.name}</h4>
                      <p className="text-xs text-zinc-500">Unit Consumption: {item.wattage >= 1000 ? `${item.wattage / 1000} kW` : `${item.wattage} W`}</p>
                    </div>
                    
                    {/* Quantity selectors */}
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => updateCount(item.id, -1)}
                        className="w-8 h-8 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center justify-center text-white font-bold transition-colors active:scale-90"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-bold text-white font-mono">{item.count}</span>
                      <button 
                        onClick={() => updateCount(item.id, 1)}
                        className="w-8 h-8 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center justify-center text-white font-bold transition-colors active:scale-90"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total Calculation Bar */}
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800/80 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Calculated Peak Demand</p>
                  <p className="text-2xl sm:text-3xl font-extrabold font-mono text-brand-blue-glow mt-1">
                    {totalLoadKw} <span className="text-sm font-sans text-white">kW</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Estimated Apparent Power</p>
                  <p className="text-xl sm:text-2xl font-extrabold font-mono text-zinc-400 mt-1">
                    {(totalLoadKw / 0.8).toFixed(2)} <span className="text-xs font-sans">kVA</span>
                  </p>
                  <span className="text-[10px] text-zinc-600 block">At 0.8 Power Factor</span>
                </div>
              </div>

            </div>

            {/* Right Column: Recommendations & Quote Sync (5 cols) */}
            <div className="lg:col-span-5 glass-panel p-6 sm:p-8 rounded-2xl border-l-2 border-brand-amber/40 bg-zinc-950/40 space-y-6">
              
              <div className="space-y-2">
                <span className="text-brand-amber text-xs font-bold tracking-widest uppercase">MUSACHI RECOMMENDED SPECIFICATION</span>
                <h3 className="text-xl font-bold text-white">Engineering Diagnostic</h3>
              </div>

              {totalLoadKw > 0 ? (
                <div className="space-y-6">
                  {/* Recommendation Card */}
                  <div className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-brand-amber/10 border border-brand-amber/30 flex items-center justify-center text-brand-amber">
                        <Zap className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-brand-amber font-extrabold text-sm uppercase tracking-wide">SYSTEM SETUP</h4>
                        <p className="text-white font-bold text-base mt-0.5">{recommendation.title}</p>
                      </div>
                    </div>
                    
                    <p className="text-zinc-400 text-xs leading-relaxed">
                      {recommendation.desc}
                    </p>

                    <div className="border-t border-zinc-800/80 pt-3">
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Engineering Spec Sheet</p>
                      <p className="text-xs text-brand-blue-glow font-mono mt-1 font-semibold leading-relaxed">
                        {recommendation.spec}
                      </p>
                    </div>
                  </div>

                  {/* Quick Tip */}
                  <div className="flex gap-3 text-xs text-zinc-500 leading-relaxed">
                    <Clock className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
                    <span>Inrush Currents: Motors and AC compressors require up to 3x starting current. Our recommended systems factor in these transient inrush spikes.</span>
                  </div>

                  {/* CTA to copy load to quote */}
                  <button 
                    onClick={applyLoadToQuote}
                    className="w-full py-4 rounded-lg bg-brand-amber hover:bg-brand-amber/90 text-black font-extrabold text-xs tracking-widest uppercase transition-all shadow-[0_0_15px_rgba(255,159,10,0.2)] hover:shadow-[0_0_25px_rgba(255,159,10,0.4)] flex items-center justify-center gap-2 group active:scale-95 cursor-pointer"
                  >
                    Apply Estimate to Quote Request
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              ) : (
                <div className="h-64 flex flex-col justify-center items-center text-center p-6 border border-dashed border-zinc-800 rounded-xl">
                  <Calculator className="w-10 h-10 text-zinc-700 mb-3 animate-[pulse_3s_infinite]" />
                  <p className="text-zinc-500 text-sm font-medium">Add electrical loads in the panel to receive our engineering recommendations.</p>
                </div>
              )}

            </div>

          </div>

        </div>
      </section>

      {/* TECHNOLOGY & INTERACTIVE CONTROL PANEL EXPLORER */}
      <section id="technology" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <span className="text-xs font-black tracking-[0.3em] text-brand-blue-glow uppercase">TECHNICAL PRECISION</span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Control Panel Automation Systems
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            Click on any component inside our simulated electrical cabinet enclosure to explore the safety features and engineering standards Musachi implements.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Simulated Electrical Cabinet Visual (7 cols) */}
          <div className="lg:col-span-7 flex justify-center">
            
            {/* Cabinet Enclosure Frame */}
            <div className="w-full max-w-lg bg-[#18181f] border-4 border-[#3a3a45] rounded-xl p-6 sm:p-8 shadow-[0_0_50px_rgba(0,0,0,0.8),inset_0_0_30px_rgba(0,0,0,0.6)] relative">
              
              {/* Cabinet Ground / Status indicators */}
              <div className="absolute top-3 left-4 flex gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
              </div>
              <div className="absolute top-2.5 right-4 text-[8px] font-mono text-zinc-600 font-bold uppercase">
                CABINET M-400-P
              </div>

              {/* Inner Mounting Plate (Orange-Grid Panel plate commonly used in high quality panels) */}
              <div className="border border-zinc-800 bg-[#2d1b0d] rounded-lg p-5 min-h-[380px] flex flex-col justify-between relative shadow-[inset_0_2px_10px_rgba(0,0,0,0.7)]">
                
                {/* Horizontal DIN Rails */}
                
                {/* Rail 1: Main Power & Protections */}
                <div className="space-y-2">
                  <div className="h-2 w-full bg-zinc-700/60 rounded border-y border-zinc-600"></div>
                  <div className="flex gap-4 items-end pl-4">
                    
                    {/* MCCB */}
                    <button 
                      onClick={() => setSelectedPanelPart("mccb")}
                      className={`w-16 h-28 border-2 flex flex-col items-center justify-between p-1.5 rounded transition-all cursor-pointer ${
                        selectedPanelPart === "mccb" 
                          ? "bg-zinc-900 border-brand-amber shadow-[0_0_15px_rgba(255,159,10,0.3)] scale-105" 
                          : "bg-zinc-800 border-zinc-600 hover:border-zinc-500"
                      }`}
                    >
                      <span className="text-[6px] text-zinc-400 font-black">MAIN BREAKER</span>
                      <div className="w-4 h-8 bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                        <div className="w-1.5 h-4 bg-brand-amber rounded-sm"></div>
                      </div>
                      <span className="text-[7px] text-brand-amber font-mono font-bold">100A</span>
                    </button>

                    {/* Surge Protector (SPD) */}
                    <button 
                      onClick={() => setSelectedPanelPart("spd")}
                      className={`w-12 h-20 border-2 flex flex-col items-center justify-between p-1 rounded transition-all cursor-pointer ${
                        selectedPanelPart === "spd" 
                          ? "bg-zinc-900 border-brand-orange shadow-[0_0_15px_rgba(255,60,0,0.3)] scale-105" 
                          : "bg-zinc-800 border-zinc-600 hover:border-zinc-500"
                      }`}
                    >
                      <span className="text-[6px] text-white font-black leading-none uppercase">SPD</span>
                      <div className="w-3.5 h-7 grid grid-cols-2 gap-0.5">
                        <div className="bg-brand-orange/80 rounded-sm"></div>
                        <div className="bg-brand-orange/80 rounded-sm"></div>
                      </div>
                      <span className="text-[6px] text-zinc-400 font-mono leading-none">TYPE 2</span>
                    </button>

                  </div>
                </div>

                {/* Rail 2: Automation PLC Brain */}
                <div className="space-y-2 mt-4">
                  <div className="h-2 w-full bg-zinc-700/60 rounded border-y border-zinc-600"></div>
                  <div className="flex gap-4 items-end pl-8">
                    
                    {/* PLC Module */}
                    <button 
                      onClick={() => setSelectedPanelPart("plc")}
                      className={`w-36 h-24 border-2 flex flex-col justify-between p-2 rounded transition-all cursor-pointer ${
                        selectedPanelPart === "plc" 
                          ? "bg-zinc-900 border-brand-blue-glow shadow-[0_0_15px_rgba(0,210,255,0.3)] scale-105" 
                          : "bg-zinc-800 border-zinc-600 hover:border-zinc-500"
                      }`}
                    >
                      <div className="w-full flex justify-between items-center border-b border-zinc-700 pb-1">
                        <span className="text-[6px] text-white font-black uppercase">SIEMENS S7-1200</span>
                        <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                      </div>
                      <div className="flex gap-1 justify-center py-2">
                        <span className="w-1 h-3 bg-zinc-700 rounded-sm"></span>
                        <span className="w-1 h-3 bg-zinc-700 rounded-sm"></span>
                        <span className="w-1 h-3 bg-zinc-700 rounded-sm"></span>
                        <span className="w-1 h-3 bg-zinc-700 rounded-sm"></span>
                      </div>
                      <span className="text-[6px] text-brand-blue-glow font-mono font-bold leading-none text-left">CPU 1214C DC/DC/RLY</span>
                    </button>

                  </div>
                </div>

                {/* Rail 3: Heavy switching & terminals */}
                <div className="space-y-2 mt-4">
                  <div className="h-2 w-full bg-zinc-700/60 rounded border-y border-zinc-600"></div>
                  <div className="flex gap-3 items-end pl-4">
                    
                    {/* Contactors */}
                    <button 
                      onClick={() => setSelectedPanelPart("contactors")}
                      className={`w-20 h-20 border-2 flex flex-col items-center justify-between p-1.5 rounded transition-all cursor-pointer ${
                        selectedPanelPart === "contactors" 
                          ? "bg-zinc-900 border-brand-blue shadow-[0_0_15px_rgba(0,102,255,0.3)] scale-105" 
                          : "bg-zinc-800 border-zinc-600 hover:border-zinc-500"
                      }`}
                    >
                      <span className="text-[5px] text-zinc-400 font-bold leading-none">CONTACTOR</span>
                      <div className="w-6 h-6 bg-zinc-950 rounded flex items-center justify-center">
                        <div className="w-3 h-3 bg-zinc-800 rounded-full border border-zinc-600"></div>
                      </div>
                      <span className="text-[6px] text-zinc-400 font-mono">3RT2015</span>
                    </button>

                    {/* Terminal Blocks */}
                    <button 
                      onClick={() => setSelectedPanelPart("terminals")}
                      className={`w-28 h-14 border-2 flex gap-0.5 p-1 rounded transition-all cursor-pointer ${
                        selectedPanelPart === "terminals" 
                          ? "bg-zinc-900 border-zinc-300 shadow-[0_0_15px_rgba(255,255,255,0.2)] scale-105" 
                          : "bg-zinc-800 border-zinc-600 hover:border-zinc-500"
                      }`}
                    >
                      <div className="flex-1 flex flex-col justify-between h-full">
                        <span className="text-[5px] text-zinc-400 font-bold leading-none">TERM. BLOCKS</span>
                        <div className="flex gap-[1px]">
                          <span className="w-1.5 h-6 bg-red-600 rounded-sm"></span>
                          <span className="w-1.5 h-6 bg-yellow-500 rounded-sm"></span>
                          <span className="w-1.5 h-6 bg-blue-600 rounded-sm"></span>
                          <span className="w-1.5 h-6 bg-zinc-500 rounded-sm"></span>
                          <span className="w-1.5 h-6 bg-green-600 rounded-sm"></span>
                        </div>
                      </div>
                    </button>

                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* Side Panel Description Card (5 cols) */}
          <div className="lg:col-span-5 glass-panel p-8 rounded-2xl space-y-6 relative border-t-4 border-brand-blue">
            <div>
              <span className="text-xs font-bold tracking-widest text-brand-blue-glow uppercase">COMPONENT TECHNICAL DETAILS</span>
              <h3 className="text-2xl font-extrabold text-white mt-1">
                {panelParts[selectedPanelPart].title}
              </h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Primary Engineering Purpose</p>
                <p className="text-sm font-semibold text-brand-amber mt-0.5">
                  {panelParts[selectedPanelPart].function}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Compliance Code / standard</p>
                <p className="text-sm font-mono text-zinc-300 mt-0.5">
                  {panelParts[selectedPanelPart].standard}
                </p>
              </div>

              <div className="border-t border-zinc-800/80 pt-4">
                <p className="text-zinc-400 text-sm leading-relaxed">
                  {panelParts[selectedPanelPart].details}
                </p>
              </div>
            </div>

            <div className="bg-brand-blue/5 border border-brand-blue/20 p-4 rounded-xl flex items-center gap-3">
              <Shield className="w-5 h-5 text-brand-blue-glow shrink-0" />
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                All Musachi control panels undergo insulation resistance checks, thermal imaging pre-testing, and compliance validation before shipping.
              </p>
            </div>
          </div>

        </div>

      </section>

      {/* WHY CHOOSE US */}
      <section id="why-us" className="py-24 relative bg-brand-dark/40 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
            <span className="text-xs font-black tracking-[0.3em] text-brand-blue-glow uppercase">BRAND PROPOSITION</span>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              Why East Africa Trusts Musachi
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base">
              We position ourselves as a specialist engineering partner, combining futuristic design with heavy-duty industrial reliability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Reason 1 */}
            <div className="glass-panel p-8 rounded-2xl space-y-4 relative overflow-hidden group">
              <div className="w-12 h-12 rounded-lg bg-brand-blue/10 border border-brand-blue/30 flex items-center justify-center text-brand-blue-glow transition-transform group-hover:scale-110">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white tracking-wide">Skilled Technical Team</h3>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                Our highly-qualified Nairobi-based technicians hold certifications and undergo continuous training to handle high-voltage operations across Kenya and the East Africa region.
              </p>
            </div>

            {/* Reason 2 */}
            <div className="glass-panel p-8 rounded-2xl space-y-4 relative overflow-hidden group">
              <div className="w-12 h-12 rounded-lg bg-brand-amber/10 border border-brand-amber/30 flex items-center justify-center text-brand-amber transition-transform group-hover:scale-110">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white tracking-wide">High-Quality Product Supply</h3>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                We reject cheap, substandard materials. All components—from circuit breakers to online UPS setups—are sourced directly from global trusted manufacturers with full warranties.
              </p>
            </div>

            {/* Reason 3 */}
            <div className="glass-panel p-8 rounded-2xl space-y-4 relative overflow-hidden group">
              <div className="w-12 h-12 rounded-lg bg-brand-orange/10 border border-brand-orange/30 flex items-center justify-center text-brand-orange transition-transform group-hover:scale-110">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white tracking-wide">Fast & Reliable Service</h3>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                We understand that downtime costs money. Our support teams provide 24/7 rapid emergency response, energy audits to optimize load factor, and speedy diagnostic testing.
              </p>
            </div>

          </div>

          {/* Motto graphic block */}
          <div className="mt-16 glass-panel p-8 sm:p-12 rounded-3xl relative overflow-hidden border border-brand-blue/20 bg-radial from-brand-blue/5 to-transparent text-center space-y-4">
            <p className="text-brand-blue-glow text-xs font-black tracking-[0.4em] uppercase">MUSACHI ELECTRICITY</p>
            <h3 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
              “Powering Progress with Precision.”
            </h3>
            <p className="text-zinc-400 max-w-xl mx-auto text-xs sm:text-sm leading-relaxed">
              We stand as a specialist provider, distinct in our commitment to clean engineering, modern technical integration, and robust client relations.
            </p>
          </div>

        </div>
      </section>

      {/* CONTACT & QUOTE INTAKE CENTER */}
      <section id="contact" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Left Column: Form (7 cols) */}
          <div className="lg:col-span-7 glass-panel p-8 rounded-2xl space-y-6">
            
            <div>
              <span className="text-xs font-black tracking-[0.3em] text-brand-blue-glow uppercase">INTAKE CENTER</span>
              <h2 className="text-3xl font-extrabold text-white tracking-tight mt-1">
                Request Engineering Specifications
              </h2>
              <p className="text-zinc-400 text-xs sm:text-sm mt-1">
                Fill in your project requirements. If you used our Load Estimator above, the calculated load has been applied.
              </p>
            </div>

            {formSubmitted ? (
              <div className="p-8 rounded-xl bg-brand-blue/10 border border-brand-blue/30 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-brand-blue/20 flex items-center justify-center text-brand-blue-glow mx-auto border border-brand-blue/30">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-white">Project Specs Submitted</h3>
                <p className="text-zinc-400 text-sm max-w-md mx-auto">
                  Success! Your technical specifications have been routed to our Lead Electrical Design Engineer. We will review your load and email a detailed commercial quote within 2 hours.
                </p>
                <button 
                  onClick={() => setFormSubmitted(false)}
                  className="px-6 py-2.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white text-xs font-bold transition-all"
                >
                  Submit Another Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-4">
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Your Name</label>
                    <input 
                      type="text" 
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      placeholder="e.g. Eng. Caleb Kamau"
                      className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Email Address</label>
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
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
                      value={formData.org}
                      onChange={(e) => setFormData({...formData, org: e.target.value})}
                      placeholder="e.g. East Africa Breweries"
                      className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Target Service</label>
                    <select 
                      value={formData.service}
                      onChange={(e) => setFormData({...formData, service: e.target.value})}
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
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Estimated Load (kW) <span className="text-zinc-600">(Optional)</span></label>
                  <input 
                    type="text" 
                    value={formData.load}
                    onChange={(e) => setFormData({...formData, load: e.target.value})}
                    placeholder="e.g. 14.5 kW"
                    className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Project Details / Message</label>
                  <textarea 
                    rows={4}
                    required
                    value={formData.msg}
                    onChange={(e) => setFormData({...formData, msg: e.target.value})}
                    placeholder="Describe your site parameters, existing supply faults, or switchgear specifications..."
                    className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm resize-none"
                  ></textarea>
                </div>

                <button 
                  type="submit"
                  disabled={formLoading}
                  className="w-full py-4 rounded-lg bg-brand-blue hover:bg-brand-blue/90 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed text-white font-extrabold text-xs tracking-widest uppercase transition-all shadow-[0_0_15px_rgba(0,102,255,0.2)] hover:shadow-[0_0_25px_rgba(0,102,255,0.4)] flex items-center justify-center gap-2 group cursor-pointer"
                >
                  {formLoading ? (
                    <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
                  ) : (
                    <>
                      SUBMIT TECHNICAL SPECIFICATION
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>

              </form>
            )}

          </div>

          {/* Right Column: Contact info & map (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="glass-panel p-8 rounded-2xl space-y-6">
              <h3 className="text-xl font-bold text-white">Nairobi Headquarters</h3>
              
              <div className="space-y-4">
                
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-brand-blue-glow shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">Head Office Location</h4>
                    <p className="text-sm text-zinc-300 font-semibold mt-0.5">Nairobi, Kenya</p>
                    <p className="text-xs text-zinc-500 mt-0.5">Serving Eastern & Central Africa</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-brand-amber shrink-0 group-hover:scale-110 group-hover:border-brand-amber/40 transition-all duration-300">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">Direct Engineering Line</h4>
                    <a href="tel:+254720739315" className="text-sm sm:text-base text-zinc-300 font-semibold mt-0.5 block hover:text-brand-amber transition-all duration-200 hover:scale-[1.03] origin-left select-all">
                      +254 720 739 315
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-brand-orange shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">Official Email</h4>
                    <a href="mailto:hmwagwi47@gmail.com" className="text-sm text-zinc-300 font-semibold mt-0.5 block hover:text-white transition-colors font-mono">
                      hmwagwi47@gmail.com
                    </a>
                  </div>
                </div>

              </div>

              {/* Sub-header safety badge */}
              <div className="border-t border-zinc-800/80 pt-6 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center text-green-500 shrink-0">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-white uppercase tracking-wider">EPRA Licensed Contractor</p>
                  <p className="text-[9px] text-zinc-500 mt-0.5">Compliant with Kenya Grid safety standards & regulatory frameworks.</p>
                </div>
              </div>

            </div>

            {/* Visual Mini Map Box */}
            <div className="h-64 rounded-2xl glass-panel relative overflow-hidden flex items-center justify-center">
              <div className="absolute inset-0 bg-[#161622]/40 opacity-40 z-0"></div>
              {/* Retro/Cyber style vectors drawn for Nairobi Grid map */}
              <svg className="w-full h-full stroke-zinc-800 fill-none z-10 opacity-30" xmlns="http://www.w3.org/2000/svg">
                <path d="M0,50 Q100,60 200,40 T400,80" strokeWidth="2" />
                <path d="M0,150 L120,120 L240,160 L400,100" strokeWidth="1" />
                <path d="M0,220 C100,200 300,280 400,220" strokeWidth="1.5" />
                <path d="M100,0 L80,300" strokeWidth="2" />
                <path d="M250,0 L270,300" strokeWidth="1.5" />
                {/* Node pulses */}
                <circle cx="270" cy="150" r="6" fill="#00d2ff" className="animate-ping" />
                <circle cx="270" cy="150" r="3" fill="#00d2ff" />
              </svg>
              
              <div className="relative z-20 text-center space-y-1">
                <MapPin className="w-8 h-8 text-brand-blue-glow mx-auto filter drop-shadow-[0_0_8px_rgba(0,210,255,0.5)]" />
                <h4 className="text-white font-extrabold text-xs tracking-wider uppercase">NAIROBI GRID CENTER</h4>
                <p className="text-[10px] text-zinc-500 font-mono">1.2921° S, 36.8219° E</p>
              </div>
            </div>

          </div>

        </div>

      </section>

      {/* FOOTER */}
      <footer className="glass-panel border-t border-white/5 py-12 relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          
          {/* Logo Footer Horizontal */}
          <div className="flex items-center gap-3">
            <div className="relative w-8 h-8">
              <Image 
                src="/logo.svg" 
                alt="Musachi Electricity Logo" 
                fill
                className="object-contain" 
              />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-sm font-black tracking-wider text-white uppercase leading-tight font-sans">
                MUSACHI
              </span>
              <span className="text-[8px] font-bold tracking-[0.25em] text-brand-blue-glow uppercase leading-none">
                ELECTRICAL
              </span>
            </div>
          </div>

          {/* Motto and copy */}
          <div className="text-center md:text-right space-y-2">
            <p className="text-xs text-zinc-500 font-semibold tracking-wider uppercase">
              MUSACHI ELECTRICAL SALES & SERVICES
            </p>
            <p className="text-[10px] text-zinc-600">
              © {new Date().getFullYear()} Musachi Electricity. All rights reserved. | Nairobi, Kenya | Powering Progress with Precision.
            </p>
            <div className="flex items-center justify-center md:justify-end gap-1.5 text-[9px] text-zinc-500 mt-1">
              <span>Designed &amp; Developed by</span>
              <a href="#" className="inline-flex items-center gap-1 hover:text-[#ff4500] transition-colors group">
                <span className="font-bold text-zinc-300 group-hover:text-white transition-colors tracking-wider">TDT</span>
                <div className="relative w-4.5 h-4.5">
                  <Image src="/tdt-logo.svg" alt="TDT Logo" fill className="object-contain" />
                </div>
              </a>
            </div>
          </div>

        </div>
      </footer>

      {/* FLOATING INTAKE CENTER MODAL */}
      {isIntakeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]">
          <div className="glass-panel w-full max-w-2xl rounded-2xl p-6 sm:p-8 relative shadow-[0_0_50px_rgba(0,102,255,0.25)] border border-white/10 max-h-[90vh] overflow-y-auto">
            
            {/* Close Button */}
            <button 
              onClick={() => { setIsIntakeModalOpen(false); setFormSubmitted(false); }}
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
                Fill in your project details. If you used our Load Estimator, the load calculation is applied.
              </p>
            </div>

            <div className="mt-6">
              {formSubmitted ? (
                <div className="p-8 rounded-xl bg-brand-blue/10 border border-brand-blue/30 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-brand-blue/20 flex items-center justify-center text-brand-blue-glow mx-auto border border-brand-blue/30">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Project Specs Submitted</h3>
                  <p className="text-zinc-400 text-sm max-w-md mx-auto">
                    Success! Your technical specifications have been routed to our Lead Electrical Design Engineer. We will review your load and email a detailed commercial quote within 2 hours.
                  </p>
                  <button 
                    onClick={() => { setIsIntakeModalOpen(false); setFormSubmitted(false); }}
                    className="px-6 py-2.5 rounded bg-brand-blue hover:bg-brand-blue/90 text-white text-xs font-bold transition-all"
                  >
                    Close Portal
                  </button>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Your Name</label>
                      <input 
                        type="text" 
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        placeholder="e.g. Eng. Caleb Kamau"
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Email Address</label>
                      <input 
                        type="email" 
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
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
                        value={formData.org}
                        onChange={(e) => setFormData({...formData, org: e.target.value})}
                        placeholder="e.g. East Africa Breweries"
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Target Service</label>
                      <select 
                        value={formData.service}
                        onChange={(e) => setFormData({...formData, service: e.target.value})}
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
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Estimated Load (kW) <span className="text-zinc-600">(Optional)</span></label>
                    <input 
                      type="text" 
                      value={formData.load}
                      onChange={(e) => setFormData({...formData, load: e.target.value})}
                      placeholder="e.g. 14.5 kW"
                      className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Project Details / Message</label>
                    <textarea 
                      rows={4}
                      required
                      value={formData.msg}
                      onChange={(e) => setFormData({...formData, msg: e.target.value})}
                      placeholder="Describe your site parameters, switchgear requirements..."
                      className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-sm resize-none"
                    ></textarea>
                  </div>

                  <button 
                    type="submit"
                    disabled={formLoading}
                    className="w-full py-3 rounded-lg bg-brand-blue hover:bg-brand-blue/90 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed text-white font-extrabold text-xs tracking-widest uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {formLoading ? (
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
