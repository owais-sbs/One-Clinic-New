"use client";

/**
 * Lightweight, dependency-free product previews. They are UI illustrations (always LTR, English),
 * rendered with plain HTML/SVG so they stay crisp and need no image assets.
 */

import {
  Bell,
  CalendarDays,
  Check,
  CreditCard,
  FileText,
  LayoutDashboard,
  MessageCircle,
  Mic,
  PhoneOff,
  Settings,
  Stethoscope,
  Users,
  Video,
  VideoIcon,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MockWindow } from "./primitives";

/* ── Small atoms ───────────────────────────────────────────────────────── */

function Avatar({ name, tone = "bg-slate-200 text-slate-600" }: { name: string; tone?: string }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold", tone)}>
      {initials}
    </span>
  );
}

function Pill({ children, tone }: { children: React.ReactNode; tone: string }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", tone)}>{children}</span>;
}

function Kpi({ label, value, delta, tone }: { label: string; value: string; delta: string; tone: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
      <p className="text-[10px] font-medium text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-slate-900">{value}</p>
      <p className={cn("mt-0.5 text-[10px] font-semibold", tone)}>{delta}</p>
    </div>
  );
}

function AreaChart({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 110" className={cn("h-full w-full", className)} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="mk-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#2CBFAE" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2CBFAE" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[20, 50, 80].map((y) => (
        <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 4" />
      ))}
      <path
        d="M0 88 C25 80, 40 70, 62 66 S105 40, 130 46 S178 78, 205 52 S262 18, 320 28 L320 110 L0 110 Z"
        fill="url(#mk-area)"
      />
      <path
        d="M0 88 C25 80, 40 70, 62 66 S105 40, 130 46 S178 78, 205 52 S262 18, 320 28"
        fill="none"
        stroke="#14b8a6"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M0 98 C30 94, 60 92, 90 84 S150 72, 180 76 S250 60, 320 56"
        fill="none"
        stroke="#0f172a"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="1 5"
      />
    </svg>
  );
}

/* ── Admin dashboard (hero) ────────────────────────────────────────────── */

const sidebarItems = [
  { icon: LayoutDashboard, active: true },
  { icon: Users },
  { icon: Stethoscope },
  { icon: CalendarDays },
  { icon: Wallet },
  { icon: MessageCircle },
  { icon: Settings },
];

export function AdminDashboardMock({ className }: { className?: string }) {
  return (
    <MockWindow url="app.oneclinic.org/admin" className={className}>
      <div className="flex">
        <aside className="hidden w-14 shrink-0 flex-col items-center gap-3 border-e border-slate-100 bg-slate-950 py-4 sm:flex">
          <span className="mb-1 grid size-8 place-items-center rounded-lg bg-white/10 text-[11px] font-bold text-white">
            C+
          </span>
          {sidebarItems.map((item, i) => (
            <span
              key={i}
              className={cn(
                "grid size-8 place-items-center rounded-lg",
                item.active ? "bg-white text-slate-900" : "text-slate-400",
              )}
            >
              <item.icon className="size-4" />
            </span>
          ))}
        </aside>

        <div className="min-w-0 flex-1 bg-slate-50/60 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900">Dashboard</p>
              <p className="text-[10px] text-slate-400">Overview · Last 30 days</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden h-7 w-32 items-center rounded-lg bg-white px-2.5 text-[10px] text-slate-400 ring-1 ring-slate-200 sm:flex">
                Search patients…
              </span>
              <span className="grid size-7 place-items-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200">
                <Bell className="size-3.5" />
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Kpi label="Appointments today" value="42" delta="▲ 12% vs last week" tone="text-emerald-600" />
            <Kpi label="Completed" value="31" delta="▲ 8% vs last week" tone="text-emerald-600" />
            <Kpi label="Active doctors" value="12" delta="3 on video today" tone="text-sky-600" />
            <Kpi label="Reschedules" value="5" delta="2 awaiting approval" tone="text-amber-600" />
          </div>

          <div className="mt-3 grid gap-2.5 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm lg:col-span-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-900">Bookings overview</p>
                <div className="flex items-center gap-3 text-[10px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <i className="size-1.5 rounded-full bg-teal-500" /> Booked
                  </span>
                  <span className="flex items-center gap-1">
                    <i className="size-1.5 rounded-full bg-slate-800" /> Completed
                  </span>
                </div>
              </div>
              <div className="mt-2 h-28">
                <AreaChart />
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm lg:col-span-2">
              <p className="text-xs font-semibold text-slate-900">Recent activity</p>
              <ul className="mt-2 space-y-2">
                {[
                  { n: "Sara Ahmed", a: "booked · Dermatology", t: "2m", tone: "bg-teal-100 text-teal-700" },
                  { n: "Omar Khan", a: "paid · ₹1,200", t: "9m", tone: "bg-sky-100 text-sky-700" },
                  { n: "Lina Haddad", a: "rescheduled", t: "21m", tone: "bg-amber-100 text-amber-700" },
                  { n: "Raj Patel", a: "completed", t: "1h", tone: "bg-emerald-100 text-emerald-700" },
                ].map((r) => (
                  <li key={r.n} className="flex items-center gap-2">
                    <Avatar name={r.n} tone={r.tone} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-slate-800">{r.n}</p>
                      <p className="truncate text-[10px] text-slate-400">{r.a}</p>
                    </div>
                    <span className="text-[10px] text-slate-300">{r.t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </MockWindow>
  );
}

/* ── Doctor portal ─────────────────────────────────────────────────────── */

export function DoctorMock({ className }: { className?: string }) {
  const rows = [
    { t: "09:00", n: "Sara Ahmed", s: "Dermatology consult", st: "Join", tone: "bg-teal-500 text-white" },
    { t: "09:30", n: "Omar Khan", s: "Follow-up", st: "Join", tone: "bg-teal-500 text-white" },
    { t: "10:15", n: "Lina Haddad", s: "Reschedule requested", st: "Review", tone: "bg-amber-100 text-amber-700" },
    { t: "11:00", n: "Raj Patel", s: "New patient", st: "Upcoming", tone: "bg-slate-100 text-slate-500" },
  ];
  return (
    <MockWindow url="app.oneclinic.org/doctor" className={className}>
      <div className="bg-slate-50/60 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-slate-900">Good morning, Dr. Mansour</p>
            <p className="text-[10px] text-slate-400">You have 4 appointments today</p>
          </div>
          <Avatar name="Dr Mansour" tone="bg-sky-100 text-sky-700" />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <Kpi label="Today" value="4" delta="2 video" tone="text-sky-600" />
          <Kpi label="Patients" value="128" delta="▲ 6 new" tone="text-emerald-600" />
          <Kpi label="Prescriptions" value="74" delta="This month" tone="text-slate-400" />
        </div>
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.t} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-2.5 shadow-sm">
              <span className="w-10 text-[11px] font-bold text-slate-900">{r.t}</span>
              <Avatar name={r.n} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-semibold text-slate-800">{r.n}</p>
                <p className="truncate text-[10px] text-slate-400">{r.s}</p>
              </div>
              <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-semibold", r.tone)}>{r.st}</span>
            </li>
          ))}
        </ul>
      </div>
    </MockWindow>
  );
}

/* ── Patient booking ───────────────────────────────────────────────────── */

export function BookingMock({ className }: { className?: string }) {
  const steps = ["Service", "Doctor", "Date", "Time", "Details", "Pay"];
  const slots = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"];
  return (
    <MockWindow url="oneclinic.org/appointment" className={className}>
      <div className="bg-gradient-to-b from-teal-50/60 to-white p-4 sm:p-5">
        <div className="flex items-center gap-1.5">
          {steps.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-1.5">
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full text-[9px] font-bold",
                  i < 3 ? "bg-teal-500 text-white" : i === 3 ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400",
                )}
              >
                {i < 3 ? <Check className="size-3" /> : i + 1}
              </span>
              <span className="hidden text-[9px] font-medium text-slate-500 sm:block">{s}</span>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-slate-200" />}
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
          <Avatar name="Dr Mansour" tone="bg-sky-100 text-sky-700" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-slate-900">Dr. Mansour</p>
            <p className="text-[10px] text-slate-400">Dermatology · Video consultation</p>
          </div>
          <span className="text-xs font-bold text-slate-900">₹1,200</span>
        </div>

        <p className="mt-4 text-[11px] font-semibold text-slate-900">Choose a time · Tue, 14 Oct</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {slots.map((s, i) => (
            <span
              key={s}
              className={cn(
                "rounded-lg py-1.5 text-center text-[10px] font-semibold ring-1",
                i === 3
                  ? "bg-slate-900 text-white ring-slate-900"
                  : i === 1 || i === 6
                    ? "bg-slate-50 text-slate-300 line-through ring-slate-100"
                    : "bg-white text-slate-700 ring-slate-200",
              )}
            >
              {s}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3">
          <span className="text-[11px] font-medium text-slate-300">Continue to patient details</span>
          <span className="text-[11px] font-semibold text-teal-300">Next →</span>
        </div>
      </div>
    </MockWindow>
  );
}

/* ── Calendar / scheduling ─────────────────────────────────────────────── */

export function CalendarMock({ className }: { className?: string }) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const blocks: { d: number; top: number; h: number; tone: string; label: string }[] = [
    { d: 0, top: 6, h: 22, tone: "bg-teal-100 text-teal-800 border-teal-300", label: "Dr. Mansour" },
    { d: 0, top: 40, h: 18, tone: "bg-sky-100 text-sky-800 border-sky-300", label: "Dr. Haddad" },
    { d: 1, top: 14, h: 26, tone: "bg-indigo-100 text-indigo-800 border-indigo-300", label: "Follow-up" },
    { d: 2, top: 4, h: 18, tone: "bg-amber-100 text-amber-800 border-amber-300", label: "Rescheduled" },
    { d: 2, top: 34, h: 24, tone: "bg-teal-100 text-teal-800 border-teal-300", label: "Dr. Mansour" },
    { d: 3, top: 20, h: 30, tone: "bg-rose-100 text-rose-800 border-rose-300", label: "Leave" },
    { d: 4, top: 8, h: 20, tone: "bg-sky-100 text-sky-800 border-sky-300", label: "Dr. Haddad" },
    { d: 4, top: 44, h: 16, tone: "bg-teal-100 text-teal-800 border-teal-300", label: "New patient" },
  ];
  return (
    <MockWindow url="app.oneclinic.org/admin/calendar" className={className}>
      <div className="bg-slate-50/60 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-900">October 2026</p>
          <div className="flex gap-1.5">
            {["Day", "Week", "Month"].map((v, i) => (
              <span
                key={v}
                className={cn(
                  "rounded-md px-2 py-1 text-[10px] font-semibold",
                  i === 1 ? "bg-slate-900 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200",
                )}
              >
                {v}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {days.map((d, i) => (
            <div key={d} className="rounded-lg bg-white p-1.5 ring-1 ring-slate-100">
              <p className="text-center text-[10px] font-semibold text-slate-500">
                {d} <span className="text-slate-300">{13 + i}</span>
              </p>
              <div className="relative mt-1.5 h-40">
                {blocks
                  .filter((b) => b.d === i)
                  .map((b, j) => (
                    <div
                      key={j}
                      style={{ top: `${(b.top / 64) * 100}%`, height: `${(b.h / 64) * 100}%` }}
                      className={cn(
                        "absolute inset-x-0 overflow-hidden rounded-md border-s-2 px-1.5 py-1 text-[9px] font-semibold",
                        b.tone,
                      )}
                    >
                      {b.label}
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </MockWindow>
  );
}

/* ── Payments & funnel ─────────────────────────────────────────────────── */

export function PaymentsMock({ className }: { className?: string }) {
  const funnel = [
    { label: "Opened checkout", pct: 100, n: 480, tone: "bg-slate-900" },
    { label: "Order created", pct: 78, n: 374, tone: "bg-slate-700" },
    { label: "Payment started", pct: 61, n: 293, tone: "bg-teal-600" },
    { label: "Booking confirmed", pct: 54, n: 259, tone: "bg-teal-400" },
  ];
  return (
    <MockWindow url="app.oneclinic.org/admin/payments" className={className}>
      <div className="bg-slate-50/60 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-900">Payments</p>
          <div className="flex gap-1.5">
            {["Bookings", "Funnel"].map((v, i) => (
              <span
                key={v}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[10px] font-semibold",
                  i === 1 ? "bg-slate-900 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200",
                )}
              >
                {v}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3 rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
          {funnel.map((f) => (
            <div key={f.label}>
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="font-semibold text-slate-700">{f.label}</span>
                <span className="text-slate-400">
                  {f.n} · {f.pct}%
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className={cn("h-full rounded-full", f.tone)} style={{ width: `${f.pct}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { l: "Abandoned", tone: "bg-rose-50 text-rose-700 ring-rose-100" },
            { l: "Order stuck", tone: "bg-amber-50 text-amber-700 ring-amber-100" },
            { l: "Email, no booking", tone: "bg-sky-50 text-sky-700 ring-sky-100" },
          ].map((p) => (
            <span key={p.l} className={cn("rounded-lg px-2 py-2 text-center text-[10px] font-semibold ring-1", p.tone)}>
              {p.l}
            </span>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
          <span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
            <CreditCard className="size-4" />
          </span>
          <div className="flex-1">
            <p className="text-[11px] font-semibold text-slate-800">OC-20418 · Sara Ahmed</p>
            <p className="text-[10px] text-slate-400">Verified on server</p>
          </div>
          <Pill tone="bg-emerald-100 text-emerald-700">Paid</Pill>
        </div>
      </div>
    </MockWindow>
  );
}

/* ── WhatsApp ──────────────────────────────────────────────────────────── */

export function WhatsAppMock({ className }: { className?: string }) {
  return (
    <div
      dir="ltr"
      lang="en"
      className={cn(
        "mx-auto w-full max-w-sm overflow-hidden rounded-[2rem] border-[6px] border-slate-900 bg-[#efeae2] text-left shadow-2xl shadow-slate-900/15",
        className,
      )}
    >
      <div className="flex items-center gap-3 bg-[#075e54] px-4 py-3 text-white">
        <span className="grid size-8 place-items-center rounded-full bg-white/15 text-[11px] font-bold">C+</span>
        <div className="flex-1">
          <p className="text-xs font-semibold">One Clinic</p>
          <p className="text-[10px] text-white/70">online</p>
        </div>
        <VideoIcon className="size-4 text-white/80" />
      </div>
      <div className="space-y-2.5 p-3.5 text-[11px] leading-snug">
        <div className="max-w-[85%] rounded-xl rounded-ss-sm bg-white p-2.5 text-slate-700 shadow-sm">
          ✅ <b>Booking confirmed</b>
          <br />
          Dr. Mansour · Tue 14 Oct, 10:30
          <br />
          Join: oneclinic.zoom.us/j/…
          <p className="mt-1 text-end text-[9px] text-slate-400">09:12</p>
        </div>
        <div className="max-w-[85%] rounded-xl rounded-ss-sm bg-white p-2.5 text-slate-700 shadow-sm">
          ⏰ <b>Reminder</b> — your appointment is tomorrow at 10:30. Reply <b>1</b> to reschedule.
          <p className="mt-1 text-end text-[9px] text-slate-400">Mon 10:30</p>
        </div>
        <div className="ms-auto max-w-[60%] rounded-xl rounded-se-sm bg-[#d9fdd3] p-2.5 text-slate-700 shadow-sm">
          Thank you! See you then 🙏
          <p className="mt-1 text-end text-[9px] text-slate-400">Mon 10:41 ✓✓</p>
        </div>
        <div className="max-w-[85%] rounded-xl rounded-ss-sm bg-white p-2.5 text-slate-700 shadow-sm">
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-2 ring-1 ring-slate-100">
            <FileText className="size-4 text-rose-500" />
            <div>
              <p className="text-[10px] font-semibold">Prescription.pdf</p>
              <p className="text-[9px] text-slate-400">Signed by Dr. Mansour</p>
            </div>
          </div>
          <p className="mt-1 text-end text-[9px] text-slate-400">Tue 11:05</p>
        </div>
      </div>
    </div>
  );
}

/* ── Video consultation ────────────────────────────────────────────────── */

export function VideoMock({ className }: { className?: string }) {
  return (
    <MockWindow url="zoom.us/j/oneclinic" className={className}>
      <div className="bg-slate-900 p-3 sm:p-4">
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { n: "Dr. Mansour", tone: "from-sky-500/30 to-sky-900/30", ring: "ring-2 ring-teal-400" },
            { n: "Sara Ahmed", tone: "from-teal-500/30 to-teal-900/30", ring: "" },
          ].map((p) => (
            <div
              key={p.n}
              className={cn(
                "relative grid aspect-[4/3] place-items-center rounded-xl bg-gradient-to-br",
                p.tone,
                p.ring,
              )}
            >
              <Avatar name={p.n} tone="bg-white/15 text-white !size-12 !text-sm" />
              <span className="absolute bottom-2 start-2 rounded-md bg-black/40 px-2 py-0.5 text-[10px] font-medium text-white">
                {p.n}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-white/10 text-white">
            <Mic className="size-4" />
          </span>
          <span className="grid size-9 place-items-center rounded-full bg-white/10 text-white">
            <Video className="size-4" />
          </span>
          <span className="grid size-9 place-items-center rounded-full bg-rose-500 text-white">
            <PhoneOff className="size-4" />
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-[10px] text-slate-300">
          <span>Attendance</span>
          <span className="flex gap-2">
            <Pill tone="bg-emerald-500/20 text-emerald-300">Doctor joined</Pill>
            <Pill tone="bg-emerald-500/20 text-emerald-300">Patient joined</Pill>
          </span>
        </div>
      </div>
    </MockWindow>
  );
}

/* ── Prescription ──────────────────────────────────────────────────────── */

export function PrescriptionMock({ className }: { className?: string }) {
  return (
    <MockWindow url="app.oneclinic.org/doctor/prescriptions" className={className}>
      <div className="grid gap-3 bg-slate-50/60 p-4 sm:grid-cols-5 sm:p-5">
        <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm sm:col-span-3">
          <div className="mb-2 flex items-center gap-1 border-b border-slate-100 pb-2">
            {["B", "I", "U", "•", "1."].map((b) => (
              <span key={b} className="grid size-6 place-items-center rounded-md bg-slate-50 text-[10px] font-bold text-slate-500">
                {b}
              </span>
            ))}
            <span className="ms-auto size-3 rounded-full bg-teal-500" />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-slate-900">Rx</p>
            {[90, 74, 82, 60, 70].map((w, i) => (
              <div key={i} className="h-2 rounded-full bg-slate-100" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm sm:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold text-slate-400">PDF preview</p>
            <FileText className="size-3.5 text-rose-500" />
          </div>
          <div className="mt-2 space-y-1.5">
            {[100, 84, 92, 70].map((w, i) => (
              <div key={i} className="h-1.5 rounded-full bg-slate-100" style={{ width: `${w}%` }} />
            ))}
          </div>
          <div className="mt-5 border-t border-dashed border-slate-200 pt-2">
            <p className="font-serif text-lg italic leading-none text-slate-700">Mansour</p>
            <p className="mt-1 text-[9px] text-slate-400">Digitally signed</p>
          </div>
          <span className="mt-3 inline-flex rounded-full bg-green-500 px-2.5 py-1 text-[10px] font-semibold text-white">
            Send on WhatsApp
          </span>
        </div>
      </div>
    </MockWindow>
  );
}

/* ── Patients ──────────────────────────────────────────────────────────── */

export function PatientsMock({ className }: { className?: string }) {
  const rows = [
    { n: "Sara Ahmed", p: "+971 50 123 4567", v: "6", st: "Active", tone: "bg-emerald-100 text-emerald-700" },
    { n: "Omar Khan", p: "+91 98765 43210", v: "3", st: "Active", tone: "bg-emerald-100 text-emerald-700" },
    { n: "Lina Haddad", p: "+962 79 555 0182", v: "1", st: "Lead", tone: "bg-amber-100 text-amber-700" },
    { n: "Raj Patel", p: "+91 91234 56780", v: "9", st: "Active", tone: "bg-emerald-100 text-emerald-700" },
  ];
  return (
    <MockWindow url="app.oneclinic.org/admin/customers" className={className}>
      <div className="bg-slate-50/60 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-900">Patients</p>
          <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-[10px] font-semibold text-white">+ Add patient</span>
        </div>
        <div className="mt-3 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
          <div className="grid grid-cols-12 border-b border-slate-100 bg-slate-50 px-3 py-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="col-span-5">Name</span>
            <span className="col-span-4">Phone</span>
            <span className="col-span-1">Visits</span>
            <span className="col-span-2 text-end">Status</span>
          </div>
          {rows.map((r) => (
            <div key={r.n} className="grid grid-cols-12 items-center border-b border-slate-50 px-3 py-2.5 last:border-0">
              <span className="col-span-5 flex items-center gap-2">
                <Avatar name={r.n} />
                <span className="truncate text-[11px] font-semibold text-slate-800">{r.n}</span>
              </span>
              <span className="col-span-4 truncate text-[10px] text-slate-500">{r.p}</span>
              <span className="col-span-1 text-[11px] font-semibold text-slate-700">{r.v}</span>
              <span className="col-span-2 text-end">
                <Pill tone={r.tone}>{r.st}</Pill>
              </span>
            </div>
          ))}
        </div>
      </div>
    </MockWindow>
  );
}

/* ── Selector ──────────────────────────────────────────────────────────── */

export function FeatureVisual({ slug, className }: { slug: string; className?: string }) {
  switch (slug) {
    case "online-booking":
      return <BookingMock className={className} />;
    case "admin-dashboard":
      return <AdminDashboardMock className={className} />;
    case "doctor-portal":
      return <DoctorMock className={className} />;
    case "scheduling":
      return <CalendarMock className={className} />;
    case "payments":
      return <PaymentsMock className={className} />;
    case "whatsapp":
      return <WhatsAppMock className={className} />;
    case "video-consultations":
      return <VideoMock className={className} />;
    case "prescriptions":
      return <PrescriptionMock className={className} />;
    case "patients-crm":
      return <PatientsMock className={className} />;
    default:
      return <AdminDashboardMock className={className} />;
  }
}
