import React, { useEffect, useState, useRef, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import {
  Search as SearchIcon,
  FileText,
  Users,
  Briefcase,
  CornerDownLeft,
  X,
  Loader2,
  ListTodo,
  FolderKanban,
  Building2,
  Megaphone,
  Truck,
  Palette,
  Globe,
  Phone,
  MapPin,
  Wallet,
  Bug,
  Activity,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { apiFetch } from "@/lib/admin/apiClient";

interface GlobalSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEmployee?: boolean;
  basePath?: string;
}

export interface SearchItem {
  id: string;
  type:
    | "page"
    | "case"
    | "employee"
    | "task"
    | "project"
    | "crm"
    | "announcement"
    | "equipment"
    | "website"
    | "phone"
    | "paint"
    | "location"
    | "expense"
    | "bug"
    | "vendor";
  title: string;
  subtitle: string;
  url: string;
  category?: string;
  keywords?: string[];
}

export function GlobalSearch({ open, onOpenChange, isEmployee = false, basePath }: GlobalSearchProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [dynamicResults, setDynamicResults] = useState<SearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const panelBase = useMemo(() => {
    if (basePath) return basePath.replace(/\/$/, "");
    if (isEmployee) return "/employee";
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/manager")) {
      return "/manager";
    }
    return "/admin";
  }, [basePath, isEmployee]);

  // Define static navigation pages scoped to the active panel
  const staticPages = useMemo<SearchItem[]>(() => {
    if (isEmployee || panelBase === "/employee") {
      return [
        { id: "e-dash", type: "page", title: "Dashboard", subtitle: "Employee Home Overview", url: "/employee/dashboard", keywords: ["home", "main", "dashboard", "overview"] },
        { id: "e-tasks", type: "page", title: "My Tasks", subtitle: "View and update your assigned tasks", url: "/employee/tasks", keywords: ["task", "todo", "jobs", "assignee", "project"] },
        { id: "e-sched", type: "page", title: "Schedule", subtitle: "View your weekly shifts and hours", url: "/employee/schedule", keywords: ["schedule", "shift", "calendar", "work"] },
        { id: "e-clock", type: "page", title: "Clock In/Out", subtitle: "Clock in, clock out, and track break status", url: "/employee/clocked", keywords: ["clock", "punch", "break", "lunch", "hours"] },
        { id: "e-logs", type: "page", title: "Time Logs", subtitle: "Your history of worked hours", url: "/employee/timeLogs", keywords: ["log", "history", "timesheet", "hours"] },
        { id: "e-pay", type: "page", title: "Payroll & Taxes", subtitle: "Paychecks, tax forms, and W4 reports", url: "/employee/payroll", keywords: ["payroll", "tax", "w4", "salary", "pay"] },
        { id: "e-leave", type: "page", title: "Leave Requests", subtitle: "Request time off, vacation, or sick leave", url: "/employee/leave-requests", keywords: ["leave", "pto", "vacation", "sick", "off"] },
        { id: "e-profile", type: "page", title: "My Profile", subtitle: "Manage personal profile and settings", url: "/employee/profile", keywords: ["profile", "me", "account", "bank", "mfa"] },
        { id: "e-news", type: "page", title: "Announcements", subtitle: "Company bulletins and updates", url: "/employee/announcements", keywords: ["news", "announcements", "board", "bulletin"] },
        { id: "e-shop", type: "page", title: "Shopping Lists", subtitle: "Create and view shopping lists", url: "/employee/shopping-lists", keywords: ["shop", "buy", "grocery", "items"] },
        { id: "e-itinerary", type: "page", title: "My Itinerary", subtitle: "View optimized routes and stops for today", url: "/employee/itinerary", keywords: ["itinerary", "route", "map", "stop", "travel"] },
        { id: "e-phone", type: "page", title: "Phone Directory", subtitle: "Company & emergency phone contacts", url: "/employee/phone-directory", keywords: ["phone", "directory", "contact", "call"] },
        { id: "e-paint", type: "page", title: "Paint & Finish Registry", subtitle: "Lookup paint colors, codes, and finishes", url: "/employee/paint-registry", keywords: ["paint", "finish", "color", "code"] },
        { id: "e-bugs", type: "page", title: "Bugs", subtitle: "View and report application bugs", url: "/employee/bugs", keywords: ["bug", "glitch", "issue", "report"] },
      ];
    }

    const isManagerPanel = panelBase === "/manager";
    const adminOrPanel = (suffix: string) => `${panelBase}${suffix}`;
    const adminOnly = (suffix: string) => `/admin${suffix}`;

    return [
      { id: "a-dash", type: "page", title: "Dashboard", subtitle: "Business overview & statistics", url: panelBase, keywords: ["home", "main", "dashboard", "overview"] },
      { id: "a-tasks", type: "page", title: "Tasks Manager", subtitle: "Manage project task lists and assignments", url: adminOrPanel("/tasks"), keywords: ["task", "todo", "jobs", "project"] },
      { id: "a-emp", type: "page", title: "Employee Directory", subtitle: "Manage staff profiles, pay rates, and shifts", url: adminOrPanel("/employees"), keywords: ["employees", "staff", "directory", "category"] },
      { id: "a-appliances", type: "page", title: "Inventory / Appliances", subtitle: "Manage equipment, appliances, and serial numbers", url: adminOrPanel("/appliances"), keywords: ["appliances", "inventory", "equipment", "serial"] },
      { id: "a-vehicles", type: "page", title: "Vehicles", subtitle: "Fleet vehicles, plates, and maintenance", url: adminOrPanel("/vehicles"), keywords: ["vehicles", "fleet", "car", "truck", "plate"] },
      { id: "a-dnh", type: "page", title: "Do Not Hire", subtitle: "Restricted applicant list", url: adminOrPanel("/do-not-hire"), keywords: ["do not hire", "blacklist", "restricted"] },
      { id: "a-loc", type: "page", title: "Locations", subtitle: "Company sites, utilities, permits, and compliance", url: adminOrPanel("/locations"), keywords: ["locations", "sites", "property", "permit", "water", "power"] },
      { id: "a-phone-dir", type: "page", title: "Phone Directory", subtitle: "Emergency services, Police, Fire, and location contacts", url: adminOrPanel("/phone-directory"), keywords: ["phone", "directory", "fire", "police", "emergency", "ambulance", "hospital", "utility", "contact", "numbers"] },
      { id: "a-paint", type: "page", title: "Paint & Finish Registry", subtitle: "Search paint formulations, color codes, sheen, and can labels", url: adminOrPanel("/paint-registry"), keywords: ["paint", "finish", "color", "code", "sheen", "primer", "walls", "coating"] },
      { id: "a-sched", type: "page", title: "Scheduling Rosters", subtitle: "Plan weekly schedules and shifts", url: adminOrPanel("/scheduling"), keywords: ["schedule", "shift", "roster", "calendar"] },
      { id: "a-time", type: "page", title: "Time Tracking", subtitle: "Monitor employee clock-ins and breaks", url: adminOrPanel("/time-tracking"), keywords: ["clock", "time", "hour", "timesheet", "break"] },
      { id: "a-pay", type: "page", title: "Payroll Management", subtitle: "Manage employee payroll periods and gross pay", url: adminOrPanel("/payroll"), keywords: ["payroll", "salary", "check", "bank", "pay"] },
      { id: "a-cases", type: "page", title: "Legal Cases", subtitle: "PACER & federal appellate court case tracking", url: adminOrPanel("/legal/cases"), keywords: ["cases", "legal", "court", "pacer", "judge"] },
      { id: "a-dead", type: "page", title: "Legal Deadlines", subtitle: "Track key legal dates and deadlines", url: adminOrPanel("/legal/deadlines"), keywords: ["deadline", "calendar", "legal", "date"] },
      { id: "a-cont", type: "page", title: "Legal Contacts", subtitle: "Witnesses, clients, opposing counsels, and judges", url: adminOrPanel("/legal/contacts"), keywords: ["contact", "legal", "lawyer", "witness", "judge"] },
      { id: "a-crm", type: "page", title: "CRM Dashboard", subtitle: "Client relations, deals, and communication", url: adminOrPanel("/crm/dashboard"), keywords: ["crm", "client", "deal", "company", "communication"] },
      { id: "a-exp", type: "page", title: "Expense Sheets", subtitle: "Track expense reports, quotes, and budgets", url: adminOnly("/expense-sheets"), keywords: ["expense", "sheet", "cost", "quote", "budget", "spending", "money"] },
      { id: "a-digital", type: "page", title: "Digital Assets & Websites", subtitle: "Active & future websites, expiration dates, social & email accounts", url: adminOnly("/digital-assets"), keywords: ["websites", "digital assets", "domain", "expiration", "social media", "email"] },
      { id: "a-health", type: "page", title: "System Health Center", subtitle: "Server CPU, RAM, Disk, Storage, Websites, and LAN Card load", url: adminOnly("/health"), keywords: ["health", "system", "lan", "network", "cpu", "ram", "storage", "server"] },
      { id: "a-bugs", type: "page", title: "Bug Reports", subtitle: "Track and resolve reported bugs", url: isManagerPanel ? "/manager/bugs" : "/admin/bug-reports", keywords: ["bug", "bugs", "issue", "glitch", "fix"] },
      { id: "a-comp", type: "page", title: "Compliance Center", subtitle: "Compliance audits, website footers, and monitoring", url: adminOrPanel("/compliance-center"), keywords: ["compliance", "audit", "logs", "monitor"] },
      { id: "a-meetings", type: "page", title: "Meetings", subtitle: "Video meetings & rooms", url: adminOrPanel("/meetings"), keywords: ["meeting", "video", "call", "room"] },
      { id: "a-msg", type: "page", title: "Messaging", subtitle: "Team chat and direct messages", url: adminOrPanel("/messaging"), keywords: ["messages", "chat", "dm"] },
      { id: "a-settings", type: "page", title: "System Settings", subtitle: "Configure profile, header, and preferences", url: adminOrPanel("/settings"), keywords: ["settings", "system", "preferences", "header"] },
      { id: "a-profile", type: "page", title: "My Profile", subtitle: "Your account details and preferences", url: adminOrPanel("/profile"), keywords: ["profile", "me", "account", "settings"] },
      { id: "a-notes", type: "page", title: "Personal Notes", subtitle: "Your personal notes and scratchpad", url: adminOnly("/personal-notes"), keywords: ["notes", "scratchpad", "draft", "personal"] },
    ];
  }, [isEmployee, panelBase]);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 80);
      setActiveIndex(0);
      setSearchError(null);
    } else {
      setQuery("");
      setDynamicResults([]);
      setSearchError(null);
    }
  }, [open]);

  // Live debounced server search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || !open) {
      setDynamicResults([]);
      setSearchError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setSearchError(null);

    const handler = setTimeout(async () => {
      try {
        const data = await apiFetch<{ items?: SearchItem[] }>(
          `/api/global-search?q=${encodeURIComponent(trimmed)}&basePath=${encodeURIComponent(panelBase)}`
        );
        if (!cancelled) {
          setDynamicResults(Array.isArray(data?.items) ? data.items : []);
          setSearchError(null);
        }
      } catch (err) {
        console.error("Global search request failed:", err);
        if (!cancelled) {
          setDynamicResults([]);
          setSearchError(err instanceof Error ? err.message : "Live search unavailable");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(handler);
    };
  }, [query, open, panelBase]);

  // Combine static matching pages + live server results
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return staticPages; // Default: show all main navigation pages

    const scoredPages = staticPages
      .map((p) => {
        const titleStr = p.title.toLowerCase();
        const subStr = p.subtitle.toLowerCase();
        const kwList = (p.keywords || []).map((k) => k.toLowerCase());
        let score = 0;
        if (titleStr.startsWith(q)) score = 100;
        else if (titleStr.includes(q)) score = 70;
        else if (kwList.some((k) => k.startsWith(q))) score = 50;
        else if (kwList.some((k) => k.includes(q)) || subStr.includes(q)) score = 20;
        return { item: p, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);

    // Put live DB records alongside matched navigation pages cleanly
    const combined = [...dynamicResults, ...scoredPages];
    const seen = new Set<string>();
    return combined.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [query, staticPages, dynamicResults]);

  // Reset index selection when results change
  useEffect(() => {
    setActiveIndex(0);
  }, [filteredItems]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected = filteredItems[activeIndex];
      if (selected) {
        handleNavigate(selected.url);
      }
    } else if (e.key === "Escape") {
      onOpenChange(false);
    }
  };

  const handleNavigate = (url: string) => {
    onOpenChange(false);
    navigate(url);
  };

  const getTypeBadge = (type: SearchItem["type"]) => {
    switch (type) {
      case "page":
        return <Badge variant="outline" className="bg-[#6366f1]/10 text-[#818cf8] border-[#6366f1]/20">Navigation</Badge>;
      case "case":
        return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Legal Case</Badge>;
      case "employee":
        return <Badge variant="outline" className="bg-sky-500/10 text-sky-400 border-sky-500/20">Staff Profile</Badge>;
      case "task":
        return <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20">Task</Badge>;
      case "project":
        return <Badge variant="outline" className="bg-violet-500/10 text-violet-400 border-violet-500/20">Project</Badge>;
      case "crm":
        return <Badge variant="outline" className="bg-rose-500/10 text-rose-400 border-rose-500/20">CRM</Badge>;
      case "announcement":
        return <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/20">Announcement</Badge>;
      case "equipment":
        return <Badge variant="outline" className="bg-cyan-500/10 text-cyan-400 border-cyan-500/20">Equipment</Badge>;
      case "website":
        return <Badge variant="outline" className="bg-teal-500/10 text-teal-400 border-teal-500/20">Website</Badge>;
      case "phone":
        return <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20">Directory</Badge>;
      case "paint":
        return <Badge variant="outline" className="bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20">Paint &amp; Finish</Badge>;
      case "location":
        return <Badge variant="outline" className="bg-lime-500/10 text-lime-400 border-lime-500/20">Location</Badge>;
      case "expense":
        return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-300 border-emerald-500/20">Expense Sheet</Badge>;
      case "bug":
        return <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/20">Bug</Badge>;
      case "vendor":
        return <Badge variant="outline" className="bg-indigo-500/10 text-indigo-300 border-indigo-500/20">Vendor</Badge>;
      default:
        return <Badge variant="outline" className="bg-slate-500/10 text-slate-400 border-slate-500/20">Result</Badge>;
    }
  };

  const getTypeIcon = (type: SearchItem["type"]) => {
    switch (type) {
      case "page":
        return <FileText className="h-4 w-4 text-[#818cf8]" />;
      case "case":
        return <Briefcase className="h-4 w-4 text-emerald-400" />;
      case "employee":
        return <Users className="h-4 w-4 text-sky-400" />;
      case "task":
        return <ListTodo className="h-4 w-4 text-amber-400" />;
      case "project":
        return <FolderKanban className="h-4 w-4 text-violet-400" />;
      case "crm":
        return <Building2 className="h-4 w-4 text-rose-400" />;
      case "announcement":
        return <Megaphone className="h-4 w-4 text-purple-400" />;
      case "equipment":
        return <Truck className="h-4 w-4 text-cyan-400" />;
      case "website":
        return <Globe className="h-4 w-4 text-teal-400" />;
      case "phone":
        return <Phone className="h-4 w-4 text-blue-400" />;
      case "paint":
        return <Palette className="h-4 w-4 text-fuchsia-400" />;
      case "location":
        return <MapPin className="h-4 w-4 text-lime-400" />;
      case "expense":
        return <Wallet className="h-4 w-4 text-emerald-300" />;
      case "bug":
        return <Bug className="h-4 w-4 text-red-400" />;
      case "vendor":
        return <Activity className="h-4 w-4 text-indigo-300" />;
      default:
        return <FileText className="h-4 w-4 text-slate-400" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-[#0F172A]/95 border border-white/10 backdrop-blur-xl shadow-2xl rounded-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Search Task Manager</DialogTitle>
          <DialogDescription>Search across tasks, projects, staff, legal cases, and system pages.</DialogDescription>
        </DialogHeader>
        {/* Search Input Area */}
        <div className="relative border-b border-white/10 flex items-center p-3.5">
          <SearchIcon className="h-5 w-5 text-slate-400 shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isEmployee ? "Search tasks, projects, announcements, pages..." : "Search tasks, projects, staff, websites, locations, bugs, pages..."}
            className="flex-1 bg-transparent text-white border-0 outline-none placeholder-slate-400 text-base"
          />
          {loading ? (
            <Loader2 className="h-4.5 w-4.5 text-slate-400 animate-spin shrink-0 ml-2" />
          ) : query ? (
            <button type="button" onClick={() => setQuery("")} className="text-slate-400 hover:text-white shrink-0 ml-2 transition-colors">
              <X className="h-4 w-4" />
            </button>
          ) : (
            <div className="text-[10px] bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-slate-400 font-mono shrink-0 select-none hidden sm:block">
              ESC
            </div>
          )}
        </div>

        {searchError && (
          <div className="mx-3 mt-2 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Server search error: {searchError} (showing matching pages)</span>
          </div>
        )}

        {/* Results List */}
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-0.5 scrollbar-thin">
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-sm">
              {loading ? "Searching..." : `No matching results found for "${query}"`}
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleNavigate(item.url)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all duration-150 group ${
                    isSelected
                      ? "bg-white/[0.07] border-l-2 border-primary/80 pl-3"
                      : "hover:bg-white/[0.03] border-l-2 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`p-2 rounded-lg transition-colors duration-150 ${
                        isSelected ? "bg-white/10" : "bg-white/[0.04]"
                      }`}
                    >
                      {getTypeIcon(item.type)}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-white leading-snug group-hover:text-white truncate">
                        {item.title}
                      </span>
                      <span className="text-xs text-slate-400 leading-normal truncate mt-0.5">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {getTypeBadge(item.type)}
                    {isSelected && (
                      <span className="text-slate-400 text-[10px] bg-white/5 px-1 py-0.5 rounded flex items-center gap-0.5">
                        <CornerDownLeft className="h-2.5 w-2.5" />
                        <span>Enter</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="border-t border-white/5 bg-black/30 p-2.5 px-4 flex items-center justify-between text-[10px] text-slate-400 font-medium">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <span className="bg-white/5 border border-white/10 rounded px-1.5 py-0.5 font-mono">↑↓</span> Arrow keys
            </span>
            <span className="flex items-center gap-1">
              <span className="bg-white/5 border border-white/10 rounded px-1.5 py-0.5 font-mono">Enter</span> Select
            </span>
          </div>
          <span className="text-[9px] uppercase tracking-wide opacity-50">Ctrl+K • Real-time Global Search</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
