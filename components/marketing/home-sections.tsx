"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Check,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  LockKeyhole,
  MessageCircle,
  Plus,
  ShieldCheck,
  Stethoscope,
  Users,
  Video,
} from "lucide-react";
import { useLang } from "@/lib/marketing/i18n";
import {
  ctaSection,
  faqSection,
  features,
  featuresSection,
  hero,
  integrationsSection,
  platformSection,
  practiceAreas,
  securitySection,
  ui,
  workflow,
} from "@/lib/marketing/content";
import { cn } from "@/lib/utils";
import { Container, LinkButton, Reveal, SectionHeading } from "./primitives";
import { AdminDashboardMock, DoctorMock } from "./mocks";

const heroCapabilityIcons = [CalendarCheck, MessageCircle, Video, ShieldCheck];

export function Hero() {
  const { t } = useLang();

  return (
    <section className="mk-hero-bg relative isolate overflow-hidden text-slate-900">
      <div aria-hidden="true" className="mk-grid-bg absolute inset-0 -z-10 opacity-40" />
      <div aria-hidden="true" className="mk-hero-orb absolute -end-40 -top-40 -z-10 size-[38rem] rounded-full" />

      <Container className="relative pb-16 pt-14 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-[0.84fr_1.16fr] lg:gap-12 xl:gap-16">
          <div className="relative z-10 mx-auto max-w-2xl text-center lg:mx-0 lg:text-start">
            <Reveal y={12}>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-800/10 bg-white/80 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-sm backdrop-blur-md sm:text-[13px]">
                <Building2 className="size-3.5 text-emerald-700" aria-hidden="true" />
                {t(hero.badge)}
              </span>
            </Reveal>

            <Reveal delay={0.06}>
              <h1 className="mk-heading mt-7 text-[2.65rem] leading-[1.08] text-slate-950 sm:text-6xl lg:text-[3.7rem] xl:text-[4.25rem]">
                {t(hero.title)}{" "}
                <span className="mk-gradient-text block pb-1">{t(hero.accent)}</span>
              </h1>
            </Reveal>

            <Reveal delay={0.12}>
              <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8 lg:mx-0">
                {t(hero.subtitle)}
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                <LinkButton href="/demo" size="lg" arrow className="w-full sm:w-auto">
                  {t(hero.primaryCta)}
                </LinkButton>
                <LinkButton href="/#platform" variant="secondary" size="lg" className="w-full sm:w-auto">
                  {t(hero.secondaryCta)}
                </LinkButton>
              </div>
            </Reveal>

            <Reveal delay={0.22}>
              <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-[13px] text-slate-600 lg:justify-start">
                {hero.highlights.map((item) => (
                  <li key={item.en} className="flex items-center gap-2">
                    <Check className="size-3.5 text-emerald-700" aria-hidden="true" />
                    {t(item)}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal delay={0.12} y={28} className="relative mx-auto w-full max-w-3xl lg:mx-0 lg:max-w-none">
            <div aria-hidden="true" className="absolute inset-8 -z-10 rounded-full bg-emerald-700/10 blur-[80px]" />
            <div className="mk-hero-product relative rounded-[1.4rem] border border-white/80 bg-white/75 p-1.5 shadow-2xl backdrop-blur-sm sm:p-2">
              <AdminDashboardMock className="!rounded-[1rem] !shadow-none" />
            </div>

            <div className="mk-float pointer-events-none absolute -bottom-7 -start-5 z-20 hidden w-56 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10 sm:block lg:-start-8">
              <div className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
                  <CalendarCheck className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Appointment confirmed</p>
                  <p className="mt-1 text-[10px] text-slate-500">Today · 10:30 AM</p>
                </div>
              </div>
            </div>

            <div className="mk-float mk-float-delay pointer-events-none absolute -end-4 -top-6 z-20 hidden items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 shadow-lg shadow-slate-900/10 xl:flex">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/50" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              <span className="text-[11px] font-medium text-slate-700">One workspace for your clinic</span>
            </div>
          </Reveal>
        </div>
      </Container>

      <div className="border-t border-emerald-900/10 bg-white/75">
        <Container className="flex flex-col items-center justify-between gap-4 py-5 sm:flex-row">
          <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-slate-500">{t(hero.workspace)}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 sm:gap-x-8">
            {hero.capabilities.map((capability, index) => {
              const Icon = heroCapabilityIcons[index];
              return (
                <span key={capability.en} className="flex items-center gap-2">
                  <Icon className="size-3.5 text-emerald-700" aria-hidden="true" />
                  {t(capability)}
                </span>
              );
            })}
          </div>
        </Container>
      </div>
    </section>
  );
}

export function PracticeAreas() {
  const { t } = useLang();
  return (
    <section className="border-b border-slate-200/80 bg-white">
      <Container className="py-8 sm:py-10">
        <p className="text-center text-sm font-medium text-slate-500">{t(practiceAreas.label)}</p>
        <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 sm:gap-x-10">
          {practiceAreas.items.map((item) => (
            <li key={item.en} className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              {t(item)}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function FeaturePreview({ id }: { id: string }) {
  const shell = "mt-6 rounded-xl border border-slate-200/80 bg-[#f8f9f7] p-3.5";

  if (id === "booking") {
    return (
      <div className={shell}>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-700">Today’s schedule</span>
          <span className="rounded-md bg-white px-2 py-1 text-[9px] font-medium text-slate-400 ring-1 ring-slate-200">View calendar</span>
        </div>
        <div className="space-y-2">
          {[
            ["09:00", "General consultation", "Confirmed"],
            ["10:30", "Follow-up visit", "Checked in"],
          ].map(([time, title, status], index) => (
            <div key={time} className="flex items-center gap-3 rounded-xl border border-slate-200/70 bg-white p-2.5 shadow-sm">
              <span className="text-[10px] font-semibold text-slate-500">{time}</span>
              <span className={cn("h-7 w-1 rounded-full", index === 0 ? "bg-emerald-600" : "bg-emerald-300")} />
              <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-slate-700">{title}</span>
              <span className="hidden rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-medium text-emerald-600 min-[420px]:block">{status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "dashboard") {
    return (
      <div className="mt-6 flex h-[118px] items-end gap-2 rounded-xl border border-slate-200/80 bg-[#f8f9f7] px-5 pb-4 pt-6">
        {[42, 62, 48, 76, 58, 88, 72, 94].map((height, index) => (
          <div key={index} className="flex h-full flex-1 items-end rounded-md bg-white">
            <div
              className={cn("w-full rounded-md", index > 5 ? "bg-emerald-600" : "bg-emerald-200")}
              style={{ height: `${height}%` }}
            />
          </div>
        ))}
      </div>
    );
  }

  if (id === "patients") {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-700">Recent patients</span>
          <span className="text-[9px] text-slate-400">View directory</span>
        </div>
        <div className="mt-2.5 space-y-2">
          {[
            ["AM", "Aisha Malik", "Last visit · 12 Nov"],
            ["JR", "James Rivera", "Last visit · 10 Nov"],
          ].map(([initials, name, visit]) => (
            <div key={name} className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-2">
              <span className="grid size-7 place-items-center rounded-full bg-[#e6eee8] text-[8px] font-semibold text-emerald-800">{initials}</span>
              <span className="min-w-0 flex-1 truncate text-[9px] font-medium text-slate-700">{name}</span>
              <span className="hidden text-[8px] text-slate-400 min-[420px]:block">{visit}</span>
              <Users className="size-3 text-slate-400" aria-hidden="true" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "doctor") {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-700">Care team</span>
          <span className="text-[9px] text-slate-400">View doctors</span>
        </div>
        <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white p-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-[#e6eee8] text-[9px] font-semibold text-emerald-800">EC</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] font-semibold text-slate-700">Dr. Emily Chen</p>
            <p className="mt-0.5 truncate text-[9px] text-slate-400">General practice · Available</p>
          </div>
          <Stethoscope className="size-3.5 text-emerald-700" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (id === "scheduling") {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between text-[9px] text-slate-400">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <span key={`${day}-${index}`} className={cn("grid size-6 place-items-center rounded-full", index === 2 && "bg-emerald-700 font-semibold text-white")}>{day}</span>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {[2, 3, 1, 4, 3, 1, 0].map((count, index) => (
            <div key={index} className="flex h-8 items-end justify-center gap-0.5">
              {Array.from({ length: count }).map((_, slot) => (
                <span key={slot} className={cn("h-2 w-1 rounded-full", index === 2 ? "bg-emerald-600" : "bg-emerald-200")} />
              ))}
            </div>
          ))}
        </div>
        <p className="mt-1 text-center text-[9px] text-slate-400">Weekly doctor availability</p>
      </div>
    );
  }

  if (id === "services") {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-700">Clinic services</span>
          <ClipboardList className="size-3.5 text-slate-400" aria-hidden="true" />
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {[
            ["General consultation", "$85"],
            ["Follow-up visit", "$60"],
          ].map(([service, fee]) => (
            <div key={service} className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2">
              <p className="truncate text-[9px] font-medium text-slate-600">{service}</p>
              <p className="mt-1 text-[10px] font-semibold text-slate-800">{fee}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "payments") {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-700">Recent payments</span>
          <CreditCard className="size-3.5 text-slate-400" aria-hidden="true" />
        </div>
        <div className="mt-2.5 space-y-2">
          {[
            ["Consultation · A. Patel", "$85.00"],
            ["Follow-up · M. Lee", "$60.00"],
          ].map(([label, amount]) => (
            <div key={label} className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-white px-2.5 py-2">
              <span className="truncate text-[9px] text-slate-600">{label}</span>
              <span className="ms-2 shrink-0 text-[9px] font-semibold text-slate-800">{amount}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "whatsapp") {
    return (
      <div className={cn(shell, "space-y-2")}>
        <div className="flex items-center gap-2">
          <span className="grid size-6 place-items-center rounded-full bg-emerald-100 text-emerald-800">
            <MessageCircle className="size-3" aria-hidden="true" />
          </span>
          <span className="text-[9px] font-semibold text-slate-600">Appointment reminder</span>
          <span className="ms-auto text-[8px] text-slate-400">10:24 AM</span>
        </div>
        <div className="ms-8 rounded-lg rounded-tl-sm bg-white px-3 py-2 text-[9px] leading-4 text-slate-600 ring-1 ring-slate-200/80">
          Your appointment is confirmed for tomorrow at 10:30 AM.
        </div>
      </div>
    );
  }

  if (id === "video") {
    return (
      <div className={cn(shell, "flex items-center gap-3")}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e6eee8] text-emerald-800">
          <Video className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold text-slate-700">Virtual consultation</p>
          <p className="mt-1 text-[9px] text-slate-400">Dr. Chen · Today, 2:30 PM</p>
        </div>
        <span className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-[9px] font-semibold text-white">Join visit</span>
      </div>
    );
  }

  if (id === "prescriptions") {
    return (
      <div className={cn(shell, "flex items-center gap-3")}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-emerald-800 ring-1 ring-slate-200">
          <FileText className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold text-slate-700">Digital prescription</p>
          <p className="mt-1 truncate text-[9px] text-slate-400">Patient record · Signed by doctor</p>
        </div>
        <CheckCircle2 className="size-4 shrink-0 text-emerald-700" aria-hidden="true" />
      </div>
    );
  }

  return null;
}

const featureLayouts = [
  "lg:col-span-7",
  "lg:col-span-5",
  "lg:col-span-4",
  "lg:col-span-4",
  "lg:col-span-4",
  "lg:col-span-4",
  "lg:col-span-4",
  "lg:col-span-4",
  "lg:col-span-6",
  "lg:col-span-6",
];

export function Features() {
  const { t } = useLang();
  return (
    <section id="features" className="scroll-mt-20 bg-[#f5f7f3] py-14 sm:py-20 lg:py-28">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={featuresSection.eyebrow} title={featuresSection.title} desc={featuresSection.desc} />
        </Reveal>

        <ul className="mt-10 grid gap-4 sm:mt-12 sm:gap-5 lg:mt-14 md:grid-cols-2 lg:grid-cols-12">
          {features.map((feature, index) => (
            <li key={feature.id} className={cn("md:col-span-1", featureLayouts[index])}>
              <Reveal delay={(index % 3) * 0.05} y={16} className="h-full">
                <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_20px_50px_-24px_rgba(36,104,79,0.18)] sm:p-7">
                  <div aria-hidden="true" className="absolute -end-16 -top-16 size-36 rounded-full bg-emerald-100/0 blur-3xl transition-colors duration-300 group-hover:bg-emerald-100/70" />
                  <div className="relative flex items-start justify-between gap-4">
                    <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100 transition-colors duration-300 group-hover:bg-emerald-600 group-hover:text-white">
                      <feature.icon className="size-5" aria-hidden="true" />
                    </span>
                    <ArrowUpRight className="size-4 text-slate-300 transition-colors group-hover:text-emerald-500" aria-hidden="true" />
                  </div>
                  <h3 className="relative mt-5 text-lg font-semibold text-slate-900">{t(feature.name)}</h3>
                  <p className="relative mt-2 text-sm leading-6 text-slate-600">{t(feature.desc)}</p>
                  <FeaturePreview id={feature.id} />
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

export function Platform() {
  const { t } = useLang();
  return (
    <section id="platform" className="scroll-mt-20 bg-white py-14 sm:py-20 lg:py-28">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={platformSection.eyebrow} title={platformSection.title} align="start" />
        </Reveal>

        <div className="mt-10 space-y-5 sm:mt-12 sm:space-y-6 lg:mt-14">
          {platformSection.items.map((item, index) => (
            <Reveal key={item.id} delay={0.05}>
              <article className="grid items-center gap-6 overflow-hidden rounded-[1.5rem] border border-slate-200/90 bg-[#f7f8f5] p-5 sm:gap-8 sm:p-8 lg:grid-cols-12 lg:gap-12 lg:p-12">
                <div className={cn("lg:col-span-4", index % 2 === 1 && "lg:order-2")}>
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <span className="grid size-9 place-items-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
                      <item.icon className="size-4" aria-hidden="true" />
                    </span>
                    {t(item.name)}
                  </span>
                  <h3 className="mk-heading mt-6 text-2xl text-slate-950 sm:text-[2rem] sm:leading-tight">
                    {t(item.title)}
                  </h3>
                  <p className="mt-4 text-[15px] leading-7 text-slate-600">{t(item.desc)}</p>
                  <ul className="mt-6 space-y-3.5">
                    {item.points.map((point) => (
                      <li key={point.en} className="flex items-start gap-3 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                        {t(point)}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={cn("relative lg:col-span-8", index % 2 === 1 && "lg:order-1")}>
                  <div aria-hidden="true" className="absolute inset-10 rounded-full bg-emerald-300/20 blur-[70px]" />
                  <div className="relative rounded-[1.1rem] border border-slate-200 bg-white p-2 shadow-sm sm:p-3">
                    {item.id === "admin" ? <AdminDashboardMock /> : <DoctorMock />}
                  </div>
                  <p className="relative mt-3 text-center text-[11px] text-slate-400">{t(ui.illustrative)}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function Workflow() {
  const { t } = useLang();
  return (
    <section id="how-it-works" className="mk-workflow-bg relative isolate scroll-mt-20 overflow-hidden py-14 sm:py-20 lg:py-28">
      <div aria-hidden="true" className="mk-grid-bg absolute inset-0 -z-10 opacity-50" />
      <Container>
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-800/10 bg-white/80 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <span className="size-1.5 rounded-full bg-emerald-700" />
              {t(workflow.eyebrow)}
            </span>
            <h2 className="mk-heading mt-5 text-3xl text-slate-950 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">{t(workflow.title)}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">{t(workflow.desc)}</p>
          </div>
        </Reveal>

        <ol className="relative mt-10 grid gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-4 lg:mt-14 lg:grid-cols-4">
          {workflow.steps.map((step, index) => (
            <li key={step.title.en} className="relative">
              <Reveal delay={index * 0.06} y={16} className="h-full">
                <div className="group h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-950/5">
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-100">
                      0{index + 1}
                    </span>
                    {index < workflow.steps.length - 1 && (
                      <ArrowRight className="hidden size-4 text-emerald-500 lg:block rtl:rotate-180" aria-hidden="true" />
                    )}
                  </div>
                  <h3 className="mt-6 text-base font-semibold text-slate-900">{t(step.title)}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{t(step.desc)}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

export function Integrations() {
  const { t } = useLang();
  return (
    <section className="bg-[#f5f7f3] py-14 sm:py-20 lg:py-28">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <SectionHeading eyebrow={integrationsSection.eyebrow} title={integrationsSection.title} desc={integrationsSection.desc} align="start" />
            <div className="mt-7 flex items-center gap-3 text-sm font-medium text-slate-600">
              <span className="grid size-8 place-items-center rounded-lg bg-emerald-100 text-emerald-700"><Check className="size-4" /></span>
              {t(ui.connectedWorkflow)}
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="grid gap-3 sm:grid-cols-2">
              {integrationsSection.items.map((item, index) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm",
                    index === integrationsSection.items.length - 1 && "sm:col-span-2",
                  )}
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{t(item.detail)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

export function Security() {
  const { t } = useLang();
  return (
    <section className="bg-white py-14 sm:py-20 lg:py-28">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <SectionHeading eyebrow={securitySection.eyebrow} title={securitySection.title} desc={securitySection.desc} align="start" />
            <ul className="mt-8 grid gap-x-7 gap-y-6 sm:mt-10 sm:grid-cols-2 sm:gap-y-8">
              {securitySection.points.map((point) => (
                <li key={point.title.en}>
                  <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
                    <point.icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">{t(point.title)}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{t(point.desc)}</p>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="mk-security-card relative isolate overflow-hidden rounded-[1.5rem] p-5 shadow-xl shadow-emerald-950/15 sm:p-8 lg:p-10">
              <div aria-hidden="true" className="mk-grid-bg-dark absolute inset-0 -z-10 opacity-40" />
              <div className="flex items-center justify-between">
                <span className="grid size-12 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/20">
                  <LockKeyhole className="size-5" aria-hidden="true" />
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-medium text-emerald-300">
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  {t(ui.protectedWorkspace)}
                </span>
              </div>
              <h3 className="mk-heading mt-8 text-2xl !text-white sm:text-3xl">{t(ui.securityTitle)}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-400">{t(ui.securityDesc)}</p>
              <div className="mt-8 space-y-3">
                {securitySection.points.slice(0, 3).map((point) => (
                  <div key={point.title.en} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] p-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-500/15 text-emerald-300">
                      <point.icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="flex-1 text-sm font-medium text-slate-200">{t(point.title)}</span>
                    <Check className="size-4 text-emerald-300" aria-hidden="true" />
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

export function Faq() {
  const { t } = useLang();
  return (
    <section id="faq" className="scroll-mt-20 border-t border-slate-200/70 bg-[#f5f7f3] py-14 sm:py-20 lg:py-28">
      <Container className="max-w-3xl">
        <Reveal>
          <SectionHeading eyebrow={faqSection.eyebrow} title={faqSection.title} />
        </Reveal>
        <Reveal delay={0.05} className="mt-9 sm:mt-12">
          <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-6 shadow-sm sm:px-8">
            {faqSection.items.map((item) => (
              <details key={item.q.en} className="group py-6 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-start text-[15px] font-semibold text-slate-900 outline-none focus-visible:text-emerald-600 sm:text-base">
                  {t(item.q)}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-50 text-slate-400 ring-1 ring-slate-200 transition-colors group-open:bg-emerald-50 group-open:text-emerald-600 group-open:ring-emerald-100">
                    <Plus className="size-4 transition-transform duration-200 group-open:rotate-45" />
                  </span>
                </summary>
                <p className="mt-3 pe-9 text-sm leading-7 text-slate-600 sm:text-[15px]">{t(item.a)}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

export function Cta() {
  const { t } = useLang();
  return (
    <section className="bg-white px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <Reveal>
        <div className="mk-cta-bg relative isolate mx-auto max-w-7xl overflow-hidden rounded-[1.5rem] px-5 py-12 text-center sm:px-12 sm:py-16 lg:rounded-[1.75rem] lg:py-20">
          <div aria-hidden="true" className="mk-grid-bg-dark absolute inset-0 -z-10 opacity-50" />
          <div aria-hidden="true" className="absolute -end-24 -top-24 -z-10 size-80 rounded-full bg-emerald-400/20 blur-[80px]" />
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-100">
            <Building2 className="size-3.5" aria-hidden="true" />
            {t(ctaSection.eyebrow)}
          </span>
          <h2 className="mk-heading mx-auto mt-6 max-w-3xl text-3xl !text-white sm:text-5xl sm:leading-[1.1]">{t(ctaSection.title)}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-emerald-100/80 sm:text-lg">{t(ctaSection.desc)}</p>
          <div className="mt-8 flex justify-center">
            <LinkButton href="/demo" variant="light" size="lg" arrow>
              {t(ctaSection.button)}
            </LinkButton>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
