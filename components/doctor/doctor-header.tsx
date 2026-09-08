"use client";

import { Bell, User, LogOut } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

export function DoctorHeader() {
  const { logout, user } = useAuth();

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
          Doctor Portal
        </span>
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
          <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 overflow-hidden shrink-0">
            {user?.doctor?.profile_photo ? (
              <img
                src={user.doctor.profile_photo}
                alt={user?.doctor?.name || "Doctor"}
                className="h-full w-full object-contain object-center"
              />
            ) : (
              <User className="h-4 w-4 text-slate-700" />
            )}
          </div>
          <span className="text-sm font-medium text-foreground hidden lg:block max-w-[160px] truncate">
            {user?.doctor?.name || user?.email}
          </span>
        </div>

        <div className="h-5 w-px bg-border mx-1" />

        <Button
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors rounded-lg"
          title="Logout"
          aria-label="Logout"
        >
          <LogOut className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}
