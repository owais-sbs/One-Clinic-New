"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  LogOut,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const items = [
  { title: "Dashboard", url: "/doctor",          icon: LayoutDashboard },
  { title: "Bookings",  url: "/doctor/bookings", icon: CalendarDays },
  { title: "Calendar",  url: "/doctor/calendar", icon: Calendar },
  { title: "Patients",  url: "/doctor/patients", icon: Users },
];

export function DoctorSidebar() {
  const { logout } = useAuth();
  const pathname = usePathname();

  const isActive = (url: string) =>
    url === "/doctor" ? pathname === "/doctor" : pathname.startsWith(url);

  const handleLogout = async () => {
    if (confirm("Are you sure you want to logout?")) {
      await logout();
    }
  };

  return (
    <Sidebar>
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-gray-100">
        <img src="/oneclinic.png" alt="OneClinic Logo" className="h-10 w-auto" />
      </div>

      <SidebarContent className="px-3 py-3 overflow-y-auto">
        <nav className="flex flex-col gap-1">
          {items.map((item) => {
            const active = isActive(item.url);
            return (
              <Link
                key={item.title}
                href={item.url}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-md hover:shadow-lg"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <item.icon
                  className={`h-5 w-5 shrink-0 ${active ? "text-white" : "text-gray-500"}`}
                />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </nav>
      </SidebarContent>

      <SidebarFooter className="px-3 py-3 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-600 transition-all duration-200 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-5 w-5 shrink-0 text-gray-500" />
          <span>Logout</span>
        </button>
      </SidebarFooter>
    </Sidebar>
  );
}
