"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  ClipboardList,
  CalendarClock,
  LogOut,
  MessageCircle,
  Headphones,
  Calendar,
  CreditCard,
  Star,
  FolderOpen,
  BadgeDollarSign,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { SidebarBrand } from "@/components/brand/sidebar-brand";

const items = [
  { title: "Dashboard",         url: "/admin",                   icon: LayoutDashboard  },
  { title: "Patients",          url: "/admin/customers",          icon: Users            },
  { title: "Bookings",          url: "/admin/reschedules",        icon: CalendarClock    },
  { title: "Payments",          url: "/admin/payments",           icon: CreditCard       },
  { title: "Doctor Earnings",   url: "/admin/doctor-earnings",    icon: BadgeDollarSign  },
  { title: "Calendar",          url: "/admin/calendar",           icon: Calendar         },
  { title: "Doctors",           url: "/admin/doctors",            icon: Stethoscope      },
  { title: "Services Master",   url: "/admin/services",           icon: ClipboardList    },
  { title: "Documents",         url: "/admin/documents",          icon: FolderOpen       },
  { title: "Patient Reviews",   url: "/admin/reviews",            icon: Star             },
  { title: "WhatsApp",          url: "/admin/whatsapp",           icon: MessageCircle    },
  { title: "Free Appointments", url: "/admin/free-appointments",  icon: Headphones       },
];

export function AdminSidebar() {
  const { logout } = useAuth();
  const pathname = usePathname();

  const isActive = (url: string) =>
    url === "/admin" ? pathname === "/admin" : pathname.startsWith(url);

  const handleLogout = async () => {
    if (confirm("Are you sure you want to logout?")) {
      await logout();
    }
  };

  return (
    <Sidebar className="border-r border-border/60 bg-white">
      <SidebarBrand />

      <SidebarContent className="overflow-y-auto px-2 py-3">
        <nav className="flex flex-col gap-0.5">
          {items.map((item) => {
            const active = isActive(item.url);
            return (
              <Link
                key={item.title}
                href={item.url}
                className={`sidebar-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                  active
                    ? "sidebar-nav-active"
                    : "text-text-secondary hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <item.icon
                  className={`h-[18px] w-[18px] shrink-0 ${active ? "text-white" : "text-text-muted"}`}
                />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </nav>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/60 px-2 py-3">
        <button
          onClick={handleLogout}
          className="sidebar-nav-item flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-secondary hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          <span>Logout</span>
        </button>
      </SidebarFooter>
    </Sidebar>
  );
}
