"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  FileText, 
  Send, 
  Phone, 
  Mail, 
  User, 
  Building, 
  Clock, 
  DollarSign, 
  Paperclip, 
  MessageSquare, 
  CheckCircle, 
  Lock, 
  ArrowLeft, 
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  MessageCircle
} from "lucide-react";
import { createQuoteRequest, syncUserToSupabase } from "@/lib/supabase";

export default function RequestQuotePage() {
  const router = useRouter();

  // Form State
  const [formData, setFormData] = useState({
    fullName: "",
    companyName: "",
    email: "",
    phone: "",
    projectType: "Power Backup Systems",
    projectDescription: "",
    budget: "",
    preferredTimeline: "1-2 Weeks",
    additionalNotes: "",
    attachmentName: ""
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Check Auth0 Session and Auto-Restore Pending Drafts
  useEffect(() => {
    async function checkAuthAndRestore() {
      try {
        const res = await fetch("/auth/profile");
        if (res.ok) {
          const profile = await res.json();
          if (profile && profile.email) {
            setIsAuthenticated(true);
            setUserEmail(profile.email);
            syncUserToSupabase(profile).catch(e => console.warn("Quote page user sync notice:", e));
            setFormData(prev => ({
              ...prev,
              email: prev.email || profile.email,
              fullName: prev.fullName || profile.name || ""
            }));

            // Check if there is a pending draft saved before Auth0 login
            const pendingDraft = localStorage.getItem("musachi_quote_draft");
            const pendingFlag = localStorage.getItem("musachi_quote_pending_submission");

            if (pendingDraft && pendingFlag === "true") {
              const parsed = JSON.parse(pendingDraft);
              setFormData(parsed);
              
              // Clear draft keys to prevent duplicate submissions
              localStorage.removeItem("musachi_quote_draft");
              localStorage.removeItem("musachi_quote_pending_submission");

              // Trigger automatic submission
              submitQuote(parsed, profile.email, profile.sub);
            }
          } else {
            setIsAuthenticated(false);
          }
        } else {
          setIsAuthenticated(false);
        }
      } catch (err) {
        setIsAuthenticated(false);
      }
    }

    checkAuthAndRestore();
  }, []);

  // Form Validation
  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.fullName.trim()) errors.fullName = "Full Name is required";
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) errors.email = "Valid Email Address is required";
    if (!formData.phone.trim()) errors.phone = "Phone Number is required";
    if (!formData.projectDescription.trim() || formData.projectDescription.length < 10) {
      errors.projectDescription = "Please describe your project (at least 10 characters)";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Helper
  const submitQuote = async (dataToSubmit = formData, authEmail = userEmail, authSub?: string) => {
    setIsSubmitting(true);
    
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: dataToSubmit.fullName,
          company_name: dataToSubmit.companyName || undefined,
          email: dataToSubmit.email || authEmail || "",
          phone: dataToSubmit.phone,
          project_type: dataToSubmit.projectType,
          project_description: dataToSubmit.projectDescription,
          budget: dataToSubmit.budget || undefined,
          preferred_timeline: dataToSubmit.preferredTimeline,
          additional_notes: dataToSubmit.additionalNotes || undefined,
          file_attachment_url: dataToSubmit.attachmentName || undefined,
          auth0_user_id: authSub || undefined,
        })
      });

      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.error || "Failed to submit quotation request.");
      }

      setIsSubmitting(false);
      setIsSubmitted(true);

      // Redirect to dashboard after 3 seconds
      setTimeout(() => {
        router.push("/dashboard");
      }, 3000);

    } catch (err: any) {
      console.error("Submission failed:", err);
      alert(err.message || "Failed to submit request. Please check your internet connection.");
      setIsSubmitting(false);
    }
  };

  // Handle Form Submit Button Click
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    if (isAuthenticated) {
      submitQuote();
    } else {
      // Unauthenticated flow: preserve draft in localStorage and redirect to Auth0 login (dashboard will finalise submission)
        localStorage.setItem("musachi_quote_draft", JSON.stringify(formData));
        localStorage.setItem("musachi_quote_pending_submission", "true");
        window.location.href = "/auth/login?returnTo=/dashboard";
    }
  };

  // WhatsApp Contact Action
  const handleWhatsApp = () => {
    const cleanPhone = "254712345678";
    const text = `Hello Eng. Elsea,\n\nI am requesting an electrical engineering quotation from Musachi Electricity.\n\nName: ${formData.fullName || "Customer"}\nEmail: ${formData.email || "N/A"}\nProject Type: ${formData.projectType}\nTimeline: ${formData.preferredTimeline}\nDetails: ${formData.projectDescription || "General project inquiry"}`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, "_blank");
  };

  // Mailto Contact Action
  const handleEmailContact = () => {
    const subject = "Request for Engineering Quotation";
    const body = `CUSTOMER INQUIRY DETAILS\n-------------------------\nCustomer Name: ${formData.fullName || "N/A"}\nEmail Address: ${formData.email || "N/A"}\nPhone Number: ${formData.phone || "N/A"}\nProject Type: ${formData.projectType}\nPreferred Timeline: ${formData.preferredTimeline}\nBudget: ${formData.budget || "Not Specified"}\n\nPROJECT DESCRIPTION:\n${formData.projectDescription || "N/A"}\n\nADDITIONAL NOTES:\n${formData.additionalNotes || "None"}`;
    window.location.href = `mailto:elsea@company.co.ke?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-brand-blue selection:text-white">
      
      {/* Header Bar */}
      <header className="h-16 border-b border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative w-8 h-8 rounded-lg bg-brand-blue/10 border border-brand-blue/30 flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-5 h-5 text-brand-blue-glow" />
          </div>
          <div>
            <span className="text-xs font-black tracking-widest text-brand-blue-glow uppercase block leading-none">MUSACHI</span>
            <span className="text-xs font-extrabold text-white tracking-tight">INTAKE CENTER</span>
          </div>
        </Link>

        <Link
          href="/"
          className="text-xs font-bold text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </Link>
      </header>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto p-6 md:p-10 space-y-8">
        
        {/* Banner Title */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-[10px] font-black tracking-[0.3em] text-brand-blue-glow uppercase">ENGINEERING SPECIFICATIONS</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Request an Engineering Quotation</h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Fill out your technical requirements below. Requests are routed directly to Lead Engineer **Elsea** and logged live into Supabase.
          </p>
        </div>

        {/* TWO COLUMN GRID: FORM & ENGINEER CONTACT CARD */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* FORM COLUMN (Spans 2) */}
          <div className="lg:col-span-2 glass-panel p-6 sm:p-8 rounded-2xl border border-white/10 relative overflow-hidden">
            
            {isSubmitted ? (
              <div className="py-12 text-center space-y-5 animate-[fadeIn_0.3s_ease-out]">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-white">Quotation Request Submitted!</h2>
                <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong className="text-white">{formData.fullName}</strong>. Your specification order has been placed into Supabase and routed live to the <strong className="text-amber-400">Admin Account Orders Portal</strong>.
                </p>
                <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-400 max-w-md mx-auto text-left space-y-1">
                  <div>Target Service: <span className="text-white font-bold">{formData.projectType}</span></div>
                  <div>Timeline: <span className="text-white">{formData.preferredTimeline}</span></div>
                  <div>Admin Order Portal: <span className="text-emerald-400 font-bold">Reflected Live (Pending - Not Viewed)</span></div>
                  <div>Lead Engineer: <span className="text-brand-blue-glow">Eng. Elsea</span></div>
                </div>
                <p className="text-[11px] text-zinc-500 animate-pulse">
                  Redirecting to Homepage in 3 seconds...
                </p>
                <Link
                  href="/"
                  className="inline-flex px-6 py-2.5 rounded-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-bold text-xs transition-all"
                >
                  Return to Homepage
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* Section 1: Contact Details */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-brand-blue-glow tracking-wider uppercase border-b border-zinc-800 pb-2">
                    1. Contact Information
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <User className="w-3 h-3 text-brand-blue-glow" /> Full Name *
                      </label>
                      <input 
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                        placeholder="e.g. Eng. Caleb Kamau"
                        className={`w-full px-4 py-2.5 rounded-lg bg-zinc-950 border text-white text-xs focus:outline-none ${
                          validationErrors.fullName ? "border-red-500 focus:border-red-500" : "border-zinc-800 focus:border-brand-blue"
                        }`}
                      />
                      {validationErrors.fullName && <p className="text-[10px] text-red-400 mt-1">{validationErrors.fullName}</p>}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Building className="w-3 h-3 text-zinc-500" /> Company / Plant <span className="text-zinc-600">(Optional)</span>
                      </label>
                      <input 
                        type="text"
                        value={formData.companyName}
                        onChange={(e) => setFormData({...formData, companyName: e.target.value})}
                        placeholder="e.g. East Africa Breweries Ltd"
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Mail className="w-3 h-3 text-brand-blue-glow" /> Email Address *
                      </label>
                      <input 
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        placeholder="e.g. kamau@company.co.ke"
                        className={`w-full px-4 py-2.5 rounded-lg bg-zinc-950 border text-white text-xs focus:outline-none ${
                          validationErrors.email ? "border-red-500 focus:border-red-500" : "border-zinc-800 focus:border-brand-blue"
                        }`}
                      />
                      {validationErrors.email && <p className="text-[10px] text-red-400 mt-1">{validationErrors.email}</p>}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-brand-amber" /> Phone Number *
                      </label>
                      <input 
                        type="text"
                        value={formData.phone}
                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        placeholder="e.g. +254 712 345 678"
                        className={`w-full px-4 py-2.5 rounded-lg bg-zinc-950 border text-white text-xs focus:outline-none ${
                          validationErrors.phone ? "border-red-500 focus:border-red-500" : "border-zinc-800 focus:border-brand-blue"
                        }`}
                      />
                      {validationErrors.phone && <p className="text-[10px] text-red-400 mt-1">{validationErrors.phone}</p>}
                    </div>
                  </div>
                </div>

                {/* Section 2: Project Specifications */}
                <div className="space-y-4 pt-2">
                  <h3 className="text-sm font-bold text-brand-blue-glow tracking-wider uppercase border-b border-zinc-800 pb-2">
                    2. Project Scope & Technical Parameters
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                        Project Type *
                      </label>
                      <select 
                        value={formData.projectType}
                        onChange={(e) => setFormData({...formData, projectType: e.target.value})}
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-xs"
                      >
                        <option>Power Backup Systems</option>
                        <option>Control Panels & Automation</option>
                        <option>Transformers & Substation</option>
                        <option>General Electrical Works</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-zinc-500" /> Preferred Timeline *
                      </label>
                      <select 
                        value={formData.preferredTimeline}
                        onChange={(e) => setFormData({...formData, preferredTimeline: e.target.value})}
                        className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-xs"
                      >
                        <option>Immediate (Emergency Repair)</option>
                        <option>1-2 Weeks</option>
                        <option>1 Month</option>
                        <option>Flexible Schedule</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <DollarSign className="w-3 h-3 text-zinc-500" /> Budget Expectation <span className="text-zinc-600">(Optional)</span>
                    </label>
                    <input 
                      type="text"
                      value={formData.budget}
                      onChange={(e) => setFormData({...formData, budget: e.target.value})}
                      placeholder="e.g. KSh 500k - 1.5M / $5,000"
                      className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 text-brand-blue-glow" /> Project Description & Switchgear Notes *
                    </label>
                    <textarea 
                      rows={4}
                      value={formData.projectDescription}
                      onChange={(e) => setFormData({...formData, projectDescription: e.target.value})}
                      placeholder="Describe your load requirements, transformer kVA, switchboard capacity, site location, or special constraints..."
                      className={`w-full px-4 py-2.5 rounded-lg bg-zinc-950 border text-white text-xs focus:outline-none resize-none ${
                        validationErrors.projectDescription ? "border-red-500 focus:border-red-500" : "border-zinc-800 focus:border-brand-blue"
                      }`}
                    ></textarea>
                    {validationErrors.projectDescription && <p className="text-[10px] text-red-400 mt-1">{validationErrors.projectDescription}</p>}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                      Additional Notes <span className="text-zinc-600">(Optional)</span>
                    </label>
                    <input 
                      type="text"
                      value={formData.additionalNotes}
                      onChange={(e) => setFormData({...formData, additionalNotes: e.target.value})}
                      placeholder="e.g. EPRA compliance certification required upon completion."
                      className="w-full px-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 focus:border-brand-blue focus:outline-none text-white text-xs"
                    />
                  </div>

                  {/* File Attachment Upload Simulation */}
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <Paperclip className="w-3 h-3 text-zinc-500" /> Single Line Diagram / Site Photo <span className="text-zinc-600">(Optional)</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-xs font-bold text-zinc-300 cursor-pointer transition-colors flex items-center gap-2">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Choose File</span>
                        <input 
                          type="file"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setFormData({ ...formData, attachmentName: e.target.files[0].name });
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                      <span className="text-xs font-mono text-zinc-400">
                        {formData.attachmentName || "No file selected"}
                      </span>
                    </div>
                  </div>

                </div>

                {/* Submit Action Button */}
                <div className="pt-4 border-t border-zinc-800 space-y-2">
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 rounded-xl bg-brand-blue hover:bg-brand-blue/90 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed text-white font-extrabold text-xs tracking-widest uppercase transition-all shadow-[0_0_25px_rgba(0,102,255,0.3)] hover:shadow-[0_0_40px_rgba(0,102,255,0.5)] flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  >
                    {isSubmitting ? (
                      <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>SUBMIT QUOTATION REQUEST</span>
                      </>
                    )}
                  </button>

                  {!isAuthenticated && (
                    <p className="text-[10px] text-zinc-500 text-center flex items-center justify-center gap-1">
                      <Lock className="w-3 h-3 text-amber-400" />
                      Unauthenticated users will be safely preserved via Auth0 login before logging to database.
                    </p>
                  )}
                </div>

              </form>
            )}

          </div>

          {/* ENGINEER CONTACT CARD (ELSE A) */}
          <div className="space-y-6">
            
            {/* Engineer Identity Card */}
            <div className="glass-panel p-6 rounded-2xl border border-brand-blue/30 relative overflow-hidden space-y-4 shadow-xl">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-brand-blue/20 border border-brand-blue/40 flex items-center justify-center text-brand-blue-glow font-black text-xl shrink-0 shadow-[0_0_15px_rgba(0,102,255,0.3)]">
                  E
                </div>
                <div>
                  <span className="text-[9px] font-bold text-emerald-400 tracking-wider uppercase block">LEAD DESIGN ENGINEER</span>
                  <h3 className="text-xl font-black text-white tracking-wide">Engineer Elsea</h3>
                  <p className="text-xs text-zinc-400">Musachi Technical Director</p>
                </div>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed border-t border-zinc-800/80 pt-3">
                Direct lead for industrial substation design, transformer installations, and automated switchgear quotes in Kenya & East Africa.
              </p>

              {/* Direct Actions */}
              <div className="space-y-2 pt-1">
                
                {/* WhatsApp Action */}
                <button 
                  onClick={handleWhatsApp}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <MessageCircle className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                    <span>Chat on WhatsApp</span>
                  </div>
                  <span className="font-mono text-[11px] text-emerald-400/80">+254 712 345 678</span>
                </button>

                {/* Email Action */}
                <button 
                  onClick={handleEmailContact}
                  className="w-full py-3 px-4 rounded-xl bg-brand-blue/20 hover:bg-brand-blue/30 border border-brand-blue/40 text-brand-blue-glow font-bold text-xs transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-brand-blue-glow group-hover:scale-110 transition-transform" />
                    <span>Send Direct Email</span>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">elsea@company.co.ke</span>
                </button>

              </div>
            </div>

            {/* Quick Support Info Box */}
            <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-2 text-xs">
              <div className="font-bold text-white flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-brand-amber" />
                <span>Response SLA Guarantee</span>
              </div>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                All engineering specs submitted via the Intake Center receive commercial review and formal written layout proposals within 2 hours during business operations.
              </p>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
