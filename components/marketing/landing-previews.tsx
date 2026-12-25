"use client";

import {
  CalendarCheck,
  Check,
  Clock3,
  FileText,
  MessageCircle,
  ShieldCheck,
  Stethoscope,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ClinicSide } from "@/lib/marketing/landing-content";

export function BentoPreview({ kind }: { kind: string }) {
  switch (kind) {
    case "booking":
      return (
        <div dir="ltr" className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-left">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Dr. Nadia Al-Mansoor · Dermatology</span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
              Available today
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {["09:30 AM", "10:30 AM", "11:15 AM"].map((slot, i) => (
              <div
                key={slot}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-center text-xs font-semibold transition-colors",
                  i === 1
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700",
                )}
              >
                {slot}
              </div>
            ))}
          </div>
        </div>
      );

    case "whatsapp":
      return (
        <div dir="ltr" className="mt-5 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-left">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-700">
            <MessageCircle className="size-3.5" />
            <span>WhatsApp Automated Reminder</span>
          </div>
          <div className="rounded-lg bg-white p-2.5 text-xs text-slate-700 shadow-xs ring-1 ring-slate-200/70">
            Hi Layla, reminder for your visit with <span className="font-semibold">Dr. Nadia</span> tomorrow at{" "}
            <span className="font-semibold text-emerald-700">10:30 AM</span>. Reply 1 to confirm.
          </div>
          <div className="flex justify-end">
            <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white">
              1 · Confirmed ✓
            </span>
          </div>
        </div>
      );

    case "queue":
      return (
        <div dir="ltr" className="mt-5 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-left">
          {[
            { name: "Amal K.", status: "In consult · Rm 2", tone: "bg-emerald-100 text-emerald-800" },
            { name: "Omar S.", status: "Checked in · 4m", tone: "bg-amber-100 text-amber-800" },
            { name: "Lina M.", status: "Confirmed · 11:00", tone: "bg-slate-200 text-slate-700" },
          ].map((p) => (
            <div key={p.name} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-xs ring-1 ring-slate-200/60">
              <span className="font-medium text-slate-800">{p.name}</span>
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", p.tone)}>{p.status}</span>
            </div>
          ))}
        </div>
      );

    case "billing":
      return (
        <div dir="ltr" className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Invoice #OC-4821</span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
              Paid · Stripe
            </span>
          </div>
          <p className="mt-2 text-lg font-semibold text-slate-900">$120.00</p>
          <p className="text-[11px] text-slate-500">Specialist Consult + Follow-up</p>
        </div>
      );

    case "daily":
      return (
        <div dir="ltr" className="mt-5 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-left">
          <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/60">
            <p className="text-[10px] text-slate-500">Today&apos;s visits</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">42</p>
          </div>
          <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/60">
            <p className="text-[10px] text-slate-500">Collected</p>
            <p className="mt-1 text-lg font-semibold text-emerald-700">$4,820</p>
          </div>
        </div>
      );

    case "emr":
      return (
        <div dir="ltr" className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-left">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">Layla Hassan · 34y · F</span>
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
              Allergy: Penicillin
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
            <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200/60">
              <span className="text-slate-400">BP</span>
              <p className="font-semibold text-slate-800">118/76</p>
            </div>
            <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200/60">
              <span className="text-slate-400">Pulse</span>
              <p className="font-semibold text-slate-800">72 bpm</p>
            </div>
            <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200/60">
              <span className="text-slate-400">Last visit</span>
              <p className="font-semibold text-slate-800">14 days</p>
            </div>
          </div>
        </div>
      );

    case "rx":
      return (
        <div dir="ltr" className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-left">
          <div className="flex items-center justify-between text-[11px] font-semibold text-teal-800">
            <span className="flex items-center gap-1.5">
              <FileText className="size-3.5" /> Digital Rx #904
            </span>
            <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px]">Signed PDF</span>
          </div>
          <div className="mt-2.5 space-y-1.5 text-xs text-slate-700">
            <div className="flex justify-between rounded-md bg-white px-2.5 py-1.5 ring-1 ring-slate-200/60">
              <span className="font-medium">Cetirizine 10mg</span>
              <span className="text-slate-500">1 tab · 7 days</span>
            </div>
            <div className="flex justify-between rounded-md bg-white px-2.5 py-1.5 ring-1 ring-slate-200/60">
              <span className="font-medium">Vitamin D3 2000 IU</span>
              <span className="text-slate-500">1 cap · 30 days</span>
            </div>
          </div>
        </div>
      );

    case "video":
      return (
        <div dir="ltr" className="mt-5 rounded-xl border border-slate-200/80 bg-slate-900 p-3.5 text-left text-white">
          <div className="flex items-center justify-between text-[11px] text-emerald-300">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-400" /> HD Video Consult
            </span>
            <span>08:42</span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-full bg-emerald-500/20 text-xs font-semibold text-emerald-200">
                LH
              </span>
              <div>
                <p className="text-xs font-semibold">Layla Hassan</p>
                <p className="text-[10px] text-slate-400">Encrypted room</p>
              </div>
            </div>
            <span className="grid size-7 place-items-center rounded-full bg-emerald-500 text-white">
              <Video className="size-3.5" />
            </span>
          </div>
        </div>
      );

    case "followup":
      return (
        <div dir="ltr" className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-left">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <CalendarCheck className="size-4 text-teal-600" />
            <span>Next follow-up: In 14 days</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">Synced with front desk &amp; WhatsApp reminder queued.</p>
        </div>
      );

    case "earnings":
      return (
        <div dir="ltr" className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-left">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>This month&apos;s share</span>
            <Wallet className="size-3.5 text-teal-600" />
          </div>
          <p className="mt-1.5 text-lg font-semibold text-slate-900">$6,450</p>
          <p className="text-[11px] text-emerald-700">64 completed consults</p>
        </div>
      );

    default:
      return null;
  }
}

export function OverviewCardPreview({ kind }: { kind: "branches" | "services" | "roles" }) {
  if (kind === "branches") {
    return (
      <div dir="ltr" className="mt-5 space-y-2 rounded-xl border border-slate-200/80 bg-white p-3.5 text-left">
        {[
          { name: "Main Polyclinic", doctors: "8 doctors · Open", active: true },
          { name: "Downtown Branch", doctors: "4 doctors · Open", active: false },
          { name: "Westside Diagnostics", doctors: "3 doctors · Open", active: false },
        ].map((b) => (
          <div
            key={b.name}
            className={cn(
              "flex items-center justify-between rounded-lg px-3 py-2 text-xs",
              b.active ? "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200" : "bg-slate-50 text-slate-700",
            )}
          >
            <span className="font-semibold">{b.name}</span>
            <span className="text-[11px] text-slate-500">{b.doctors}</span>
          </div>
        ))}
      </div>
    );
  }

  if (kind === "services") {
    return (
      <div dir="ltr" className="mt-5 space-y-2 rounded-xl border border-slate-200/80 bg-white p-3.5 text-left">
        {[
          { name: "General Consultation", meta: "20 min · $45" },
          { name: "Specialist Follow-up", meta: "15 min · $30" },
          { name: "HD Video Consult", meta: "20 min · $40" },
        ].map((s) => (
          <div key={s.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
            <span className="font-medium text-slate-800">{s.name}</span>
            <span className="font-mono text-[11px] text-emerald-700">{s.meta}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div dir="ltr" className="mt-5 space-y-2 rounded-xl border border-slate-200/80 bg-white p-3.5 text-left">
      {[
        { role: "Clinic Admin", access: "Branches, billing & reports", icon: ShieldCheck },
        { role: "Doctor", access: "Charts, Rx & video visits", icon: Stethoscope },
        { role: "Front Desk", access: "Bookings, queue & check-in", icon: Users },
      ].map(({ role, access, icon: Icon }) => (
        <div key={role} className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2 text-xs">
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-emerald-100 text-emerald-700">
            <Icon className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800">{role}</p>
            <p className="truncate text-[10px] text-slate-500">{access}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function WalkthroughStage({ chapterIndex }: { chapterIndex: number }) {
  return (
    <div dir="ltr" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-rose-300" />
          <span className="size-2.5 rounded-full bg-amber-300" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="ms-2 rounded-md bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200/80">
            app.oneclinic.org
          </span>
        </div>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
          Live Sample
        </span>
      </div>

      <div className="p-6 sm:p-8">
        {chapterIndex === 0 && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Step 1 · Select Doctor &amp; Time</p>
              <p className="mt-2 text-base font-semibold text-slate-900">Dr. Nadia Al-Mansoor</p>
              <p className="text-xs text-slate-500">Dermatology · Main Polyclinic</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {["09:30 AM", "10:30 AM", "11:15 AM", "01:00 PM"].map((t, i) => (
                  <div
                    key={t}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-center text-xs font-semibold",
                      i === 1 ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 text-slate-700",
                    )}
                  >
                    {t}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/80">
              <div>
                <p className="text-xs font-semibold text-slate-500">Booking Summary</p>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Specialist Consultation</span>
                    <span className="font-semibold text-slate-900">$60.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Date &amp; Time</span>
                    <span className="font-medium text-slate-800">Today · 10:30 AM</span>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white">
                <span>Paid via Stripe</span>
                <Check className="size-4" />
              </div>
            </div>
          </div>
        )}

        {chapterIndex === 1 && (
          <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <MessageCircle className="size-4" /> WhatsApp Business API
              </span>
              <span className="text-[11px] text-slate-400">Sent automatically</span>
            </div>
            <div className="rounded-xl bg-white p-4 text-sm leading-relaxed text-slate-700 shadow-xs ring-1 ring-slate-200/70">
              Hello <span className="font-semibold">Layla</span>, your appointment with{" "}
              <span className="font-semibold">Dr. Nadia Al-Mansoor</span> is confirmed for{" "}
              <span className="font-semibold text-emerald-700">Today at 10:30 AM</span> at Main Polyclinic.
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Status: Delivered &amp; Confirmed</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <Clock3 className="size-3.5" /> 24h reminder queued
              </span>
            </div>
          </div>
        )}

        {chapterIndex === 2 && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Patient Chart · Layla Hassan</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-400">BP</span>
                  <p className="font-semibold text-slate-900">118/76</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-400">Temp</span>
                  <p className="font-semibold text-slate-900">36.7°C</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-400">Weight</span>
                  <p className="font-semibold text-slate-900">62 kg</p>
                </div>
              </div>
              <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                Clinical note: Mild seasonal dermatitis. Prescribed topical relief &amp; 14-day review.
              </p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-900">Digital Prescription #OC-904</span>
                <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                  Signed
                </span>
              </div>
              <div className="mt-3 space-y-2 text-xs">
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-teal-100">
                  <p className="font-semibold text-slate-900">Cetirizine 10mg</p>
                  <p className="text-slate-500">1 tablet once daily · 7 days</p>
                </div>
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-teal-100">
                  <p className="font-semibold text-slate-900">Hydrocortisone Cream 1%</p>
                  <p className="text-slate-500">Apply twice daily · 5 days</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {chapterIndex === 3 && (
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Today's Revenue", value: "$4,820", note: "+14% vs last week" },
              { label: "Doctor Payouts", value: "$3,130", note: "Auto-calculated share" },
              { label: "Follow-ups Queued", value: "18", note: "WhatsApp scheduled" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{stat.value}</p>
                <p className="mt-1 text-xs text-emerald-700">{stat.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function HeroDualPreview({ activeSide }: { activeSide: ClinicSide }) {
  return (
    <div dir="ltr" className="grid gap-5 lg:grid-cols-2">
      <div
        className={cn(
          "group overflow-hidden rounded-3xl border bg-white transition-all duration-300",
          activeSide === "operations"
            ? "border-teal-500/60 shadow-xl shadow-teal-950/10 ring-1 ring-teal-500/20"
            : "border-slate-200/90 shadow-sm hover:border-slate-300",
        )}
      >
        <div className="relative h-40 w-full overflow-hidden sm:h-48">
          <img
            src="/images/hero-clinic-desk.jpg"
            alt="Modern clinic reception desk"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
          <div className="absolute inset-x-5 bottom-3 flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-teal-200">Front Desk · Main Branch</span>
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 shadow-xs">
              42 visits today
            </span>
          </div>
        </div>

        <div className="space-y-2 p-4">
          {[
            { time: "10:00 AM", patient: "Amal Al-Harbi", doctor: "Dr. Nadia · Dermatology", badge: "In consult" },
            { time: "10:30 AM", patient: "Omar Al-Qahtani", doctor: "Dr. Tariq · Cardiology", badge: "Checked in" },
            { time: "11:00 AM", patient: "Lina Mansoor", doctor: "Dr. Sara · Video Visit", badge: "Confirmed" },
          ].map((row) => (
            <div
              key={row.time}
              className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2 text-xs transition-colors hover:bg-teal-50/50"
            >
              <div>
                <p className="font-semibold text-slate-900">
                  {row.time} · {row.patient}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{row.doctor}</p>
              </div>
              <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-semibold text-teal-800">
                {row.badge}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        className={cn(
          "group overflow-hidden rounded-3xl border bg-white transition-all duration-300",
          activeSide === "doctors"
            ? "border-cyan-500/60 shadow-xl shadow-cyan-950/10 ring-1 ring-cyan-500/20"
            : "border-slate-200/90 shadow-sm hover:border-slate-300",
        )}
      >
        <div className="relative h-40 w-full overflow-hidden sm:h-48">
          <img
            src="/images/hero-clinic-consult.jpg"
            alt="Doctor consulting with patient using tablet"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
          <div className="absolute inset-x-5 bottom-3 flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-cyan-200">Doctor Workspace · Consult</span>
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800 shadow-xs">
              EMR + Digital Rx
            </span>
          </div>
        </div>

        <div className="p-4">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">Amal Al-Harbi · 31y</p>
                <p className="text-[11px] text-slate-500">BP 118/76 · Pulse 70 bpm · No allergies</p>
              </div>
              <span className="grid size-8 place-items-center rounded-lg bg-teal-100 text-teal-700">
                <Stethoscope className="size-4" />
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg border border-slate-200/70 bg-white px-3 py-2 text-slate-700">
                <span className="block text-[10px] text-slate-400">Prescription</span>
                <span className="font-semibold text-slate-900">Cetirizine 10mg · 7d</span>
              </div>
              <div className="rounded-lg border border-slate-200/70 bg-white px-3 py-2 text-slate-700">
                <span className="block text-[10px] text-slate-400">Follow-up</span>
                <span className="font-semibold text-slate-900">14 days · WhatsApp</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
