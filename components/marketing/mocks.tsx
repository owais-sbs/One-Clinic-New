"use client";

/** Crisp, lightweight product illustrations. Preview data is illustrative only. */

import {
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  LayoutDashboard,
  MessageCircle,
  MoreHorizontal,
  Search,
  Settings,
  Stethoscope,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MockWindow } from "./primitives";

function Avatar({ name, tone = "bg-slate-100 text-slate-600" }: { name: string; tone?: string }) {
  const initials = name.split(" ").map((part) => part[0]).slice(0, 2).join("");
  return (
    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[9px] font-semibold", tone)}>
      {initials}
    </span>
  );
}

function Kpi({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: LucideIcon }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white p-2 shadow-[0_2px_8px_rgba(15,23,42,0.025)] min-[400px]:p-2.5 sm:p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[8px] font-medium text-slate-400 min-[400px]:text-[9px]">{label}</p>
        <span className="hidden size-5 shrink-0 place-items-center rounded-md bg-emerald-50 text-emerald-500 min-[480px]:grid">
          <Icon className="size-3" />
        </span>
      </div>
      <p className="mt-1.5 text-xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-0.5 truncate text-[8px] text-slate-400 min-[400px]:text-[9px]">{note}</p>
    </div>
  );
}

function AreaChart() {
  return (
    <svg viewBox="0 0 360 112" className="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="mk-emerald-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#397b5e" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#397b5e" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[20, 50, 80, 110].map((y) => (
        <line key={y} x1="0" x2="360" y1={y} y2={y} stroke="#e8eaf1" strokeDasharray="3 5" />
      ))}
      <path
        d="M0 91 C28 87, 44 70, 68 73 S112 50, 138 56 S178 77, 207 49 S253 58, 279 31 S326 24, 360 16 L360 112 L0 112 Z"
        fill="url(#mk-emerald-area)"
      />
      <path
        d="M0 91 C28 87, 44 70, 68 73 S112 50, 138 56 S178 77, 207 49 S253 58, 279 31 S326 24, 360 16"
        fill="none"
        stroke="#397b5e"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="279" cy="31" r="4" fill="#fff" stroke="#397b5e" strokeWidth="2.5" />
    </svg>
  );
}

const sidebarItems = [
  { icon: LayoutDashboard, active: true, label: "Dashboard" },
  { icon: Users, label: "Patients" },
  { icon: Stethoscope, label: "Doctors" },
  { icon: CalendarDays, label: "Calendar" },
  { icon: Wallet, label: "Payments" },
  { icon: MessageCircle, label: "Messages" },
  { icon: Settings, label: "Settings" },
];

const appointments = [
  { time: "09:00", name: "Sara Ahmed", service: "Dermatology", status: "Checked in", tone: "bg-emerald-50 text-emerald-700" },
  { time: "10:30", name: "Omar Khan", service: "Follow-up", status: "Confirmed", tone: "bg-emerald-50 text-emerald-700" },
  { time: "11:15", name: "Lina Haddad", service: "Consultation", status: "Upcoming", tone: "bg-slate-100 text-slate-500" },
];

export function AdminDashboardMock({ className }: { className?: string }) {
  return (
    <MockWindow url="app.oneclinic.org/dashboard" className={className}>
      <div className="flex bg-[#f6f7fb]">
        <aside className="hidden w-12 shrink-0 flex-col items-center border-e border-slate-200/70 bg-white py-3 sm:flex">
          <span className="mb-4 grid size-7 place-items-center rounded-lg bg-emerald-600 text-[10px] font-bold text-white">C+</span>
          <div className="flex flex-col gap-2">
            {sidebarItems.map((item) => (
              <span
                key={item.label}
                className={cn(
                  "grid size-7 place-items-center rounded-lg",
                  item.active ? "bg-emerald-50 text-emerald-600" : "text-slate-400",
                )}
              >
                <item.icon className="size-3.5" />
              </span>
            ))}
          </div>
        </aside>

        <div className="min-w-0 flex-1 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-900 sm:text-sm">Good morning, Olivia</p>
              <p className="mt-0.5 text-[9px] text-slate-400">Here’s what’s happening at your clinic.</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="hidden h-7 w-28 items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2 text-[9px] text-slate-400 md:flex">
                <Search className="size-3" /> Search
              </span>
              <span className="grid size-7 place-items-center rounded-lg border border-slate-200/80 bg-white text-slate-400">
                <Bell className="size-3" />
              </span>
              <Avatar name="Olivia Martin" tone="bg-emerald-600 text-white" />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <Kpi label="Appointments" value="24" note="8 left today" icon={CalendarDays} />
            <Kpi label="Patients" value="18" note="6 this week" icon={Users} />
            <Kpi label="Revenue" value="$8.4k" note="This month" icon={Wallet} />
          </div>

          <div className="mt-2.5 grid gap-2.5 md:grid-cols-5">
            <div className="rounded-xl border border-slate-200/70 bg-white p-3 shadow-[0_2px_8px_rgba(15,23,42,0.025)] md:col-span-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-slate-800">Appointment overview</p>
                  <p className="mt-0.5 text-[8px] text-slate-400">Your clinic at a glance</p>
                </div>
                <span className="flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 text-[8px] text-slate-400 ring-1 ring-slate-200/70">
                  This week <ChevronDown className="size-2.5" />
                </span>
              </div>
              <div className="mt-2 h-[92px]"><AreaChart /></div>
              <div className="flex justify-between px-1 text-[7px] text-slate-300">
                <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-white p-3 shadow-[0_2px_8px_rgba(15,23,42,0.025)] md:col-span-2">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold text-slate-800">Today’s schedule</p>
                <MoreHorizontal className="size-3.5 text-slate-300" />
              </div>
              <ul className="mt-2 space-y-2">
                {appointments.map((appointment) => (
                  <li key={appointment.time} className="flex items-center gap-2">
                    <Avatar name={appointment.name} tone={appointment.tone} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[9px] font-semibold text-slate-700">{appointment.name}</p>
                      <p className="mt-0.5 truncate text-[8px] text-slate-400">{appointment.time} · {appointment.service}</p>
                    </div>
                    <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" />
                  </li>
                ))}
              </ul>
              <div className="mt-2.5 flex items-center justify-center gap-1 rounded-lg bg-emerald-50 py-1.5 text-[8px] font-medium text-emerald-600">
                View calendar <CalendarDays className="size-2.5" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </MockWindow>
  );
}

export function DoctorMock({ className }: { className?: string }) {
  return (
    <MockWindow url="app.oneclinic.org/doctor" className={className}>
      <div className="bg-[#f6f7fb] p-3 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-900 sm:text-sm">Good morning, Dr. Mansour</p>
            <p className="mt-0.5 text-[9px] text-slate-400">Your day, patient history and prescriptions in one place.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pe-1 ps-2.5">
            <span className="hidden text-[9px] font-medium text-slate-500 sm:block">Dr. Mansour</span>
            <Avatar name="Dr Mansour" tone="bg-emerald-600 text-white" />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <Kpi label="Today" value="08" note="2 video visits" icon={CalendarDays} />
          <Kpi label="Patients" value="128" note="6 records" icon={Users} />
          <Kpi label="Prescriptions" value="12" note="This week" icon={FileText} />
        </div>

        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.025)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2.5">
            <p className="text-[10px] font-semibold text-slate-800">Upcoming appointments</p>
            <span className="flex items-center gap-1 text-[8px] text-slate-400"><Clock3 className="size-2.5" /> Thursday, 3 December</span>
          </div>
          <ul className="divide-y divide-slate-100 px-3">
            {[
              { time: "09:00", name: "Sara Ahmed", service: "Dermatology consult", action: "Start visit" },
              { time: "09:45", name: "Omar Khan", service: "Follow-up · Video", action: "Join call" },
              { time: "10:30", name: "Lina Haddad", service: "New patient", action: "View record" },
              { time: "11:15", name: "Raj Patel", service: "Routine consultation", action: "View record" },
            ].map((row, index) => (
              <li key={row.time} className="flex items-center gap-2.5 py-2.5">
                <span className="w-8 text-[9px] font-semibold text-slate-500">{row.time}</span>
                <Avatar name={row.name} tone={index === 0 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[9px] font-semibold text-slate-700">{row.name}</p>
                  <p className="mt-0.5 truncate text-[8px] text-slate-400">{row.service}</p>
                </div>
                <span className={cn(
                  "rounded-md px-2 py-1 text-[8px] font-medium",
                  index < 2 ? "bg-emerald-600 text-white" : "bg-slate-50 text-slate-500 ring-1 ring-slate-200",
                )}>
                  {row.action}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50/60 py-2 text-[8px] font-medium text-emerald-600">
            <Check className="size-2.5" /> Patient records are ready for today’s visits
          </div>
        </div>
      </div>
    </MockWindow>
  );
}
