"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Bell, Search, LogOut, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

type SearchResult = {
  id: string;
  name: string;
  subtitle: string;
  type: "Patient" | "Doctor" | "Booking";
  url: string;
};

const TYPE_COLOR: Record<string, string> = {
  Patient: "bg-slate-100 text-slate-800",
  Doctor:  "bg-slate-100 text-slate-800",
  Booking: "bg-slate-100 text-slate-800",
};

function getInitials(email?: string | null) {
  if (!email) return "A";
  return email
    .split("@")[0]
    .split(/[._-]/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function AdminHeader() {
  const { logout, user } = useAuth();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(value)}`);
        const data = await res.json();
        setResults(data.results ?? []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
  };

  const handleSelect = (url: string) => {
    setOpen(false);
    setSearchTerm("");
    setResults([]);
    router.push(url);
  };

  const handleLogout = async () => {
    if (confirm("Are you sure you want to logout?")) {
      await logout();
    }
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border/60 bg-white/90 backdrop-blur-sm px-6 shadow-sm z-10">
      {/* Left */}
      <div className="flex items-center gap-3">
        <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground transition-colors" />
        <div className="h-5 w-px bg-border" />
        <span className="text-sm font-semibold text-foreground tracking-tight hidden sm:block">
          Admin Portal
        </span>
      </div>

      {/* Center — global search */}
      <div ref={containerRef} className="relative flex-1 max-w-md hidden md:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        {searching && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
        )}
        <Input
          type="search"
          placeholder="Search patients, doctors, bookings..."
          value={searchTerm}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          className="pl-9 pr-9 h-10 rounded-full bg-slate-50 border-slate-200 focus-visible:bg-white focus-visible:border-slate-400 focus-visible:ring-slate-900/10 transition-all"
        />

        {/* Dropdown */}
        {open && (
          <div className="absolute top-full mt-1.5 left-0 right-0 bg-white rounded-xl border border-border shadow-lg z-50 overflow-hidden">
            {results.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">
                No results found.
              </p>
            ) : (
              <ul>
                {results.map((item) => (
                  <li key={item.id}>
                    <button
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-muted/60 transition-colors text-left"
                      onClick={() => handleSelect(item.url)}
                    >
                      <span
                        className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${TYPE_COLOR[item.type] ?? "bg-muted text-muted-foreground"}`}
                      >
                        {item.type}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text-primary truncate">
                          {item.name}
                        </p>
                        {item.subtitle && (
                          <p className="text-xs text-muted-foreground truncate">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="relative text-muted-foreground hover:text-foreground hover:bg-muted transition-colors rounded-lg"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-destructive" />
        </Button>

        <div className="h-5 w-px bg-border mx-1" />

        <div className="flex items-center gap-2.5 px-2">
          <div className="h-8 w-8 rounded-full bg-slate-100 text-slate-900 flex items-center justify-center text-xs font-bold shrink-0 select-none">
            {getInitials(user?.email)}
          </div>
          <span className="text-sm font-medium text-foreground hidden lg:block max-w-[160px] truncate">
            {user?.email}
          </span>
        </div>

        <div className="h-5 w-px bg-border mx-1" />

        <Button
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors rounded-lg"
          title="Logout"
        >
          <LogOut className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}
