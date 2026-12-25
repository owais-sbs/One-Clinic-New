"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Globe,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  Pause,
  Phone,
  Play,
  Plus,
  Receipt,
  Sparkles,
  X,
} from "lucide-react";
import { useLang } from "@/lib/marketing/i18n";
import { brand } from "@/lib/marketing/content";
import {
  contactData,
  contactFeatureOptions,
  faqData,
  finalCtaData,
  foundationData,
  heroData,
  integrationsData,
  overviewData,
  pricingData,
  solutionsData,
  statsStripData,
  useCasesData,
  videoShowcaseData,
  walkthroughData,
  type ClinicSide,
} from "@/lib/marketing/landing-content";
import { cn } from "@/lib/utils";
import { Container, Reveal } from "./primitives";
import { BentoPreview, HeroDualPreview, OverviewCardPreview, WalkthroughStage } from "./landing-previews";

function InlineEmailCapture({
  inputId,
  source = "hero",
}: {
  inputId: string;
  source?: "hero" | "cta";
}) {
  const { t, lang } = useLang();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      router.push("/demo");
      return;
    }

    setError(null);
    setSending(true);
    try {
      const res = await fetch("/api/quick-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, source, language: lang }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error || "Could not send demo request.");
        setSending(false);
        return;
      }

      router.push(`/demo?email=${encodeURIComponent(trimmed)}`);
    } catch {
      setError("Network error. Please try again.");
      setSending(false);
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col items-center">
      <form
        onSubmit={onSubmit}
        className="flex w-full flex-col gap-2 rounded-full border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/5 transition-all focus-within:border-teal-500 focus-within:ring-4 focus-within:ring-teal-500/20 min-[380px]:flex-row min-[380px]:items-center"
      >
        <label htmlFor={inputId} className="sr-only">
          {t(heroData.emailPlaceholder)}
        </label>
        <input
          id={inputId}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          placeholder={t(heroData.emailPlaceholder)}
          className="mk-email-input h-11 w-full min-w-0 flex-1 rounded-full bg-transparent ps-4 text-[15px] text-slate-900 placeholder:text-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending}
          className="mk-btn-pill mk-btn-emerald h-11 px-5 text-sm disabled:pointer-events-none disabled:opacity-70"
        >
          {sending ? <Loader2 className="size-4 animate-spin" /> : null}
          {t(heroData.ctaLabel)}
          {!sending && <ArrowRight className="size-4 rtl:rotate-180" />}
        </button>
      </form>
      {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export function Hero() {
  const { t } = useLang();

  return (
    <section className="mk-hero-bg relative isolate flex min-h-[calc(100vh-72px)] items-center overflow-hidden border-b border-slate-200/70 py-12">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <Reveal y={8}>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/95 px-4 py-1.5 text-xs font-semibold text-teal-800 shadow-2xs">
              <Building2 className="size-3.5 text-teal-600" aria-hidden="true" />
              {t(heroData.badge)}
            </span>
          </Reveal>

          <Reveal delay={0.04}>
            <h1 className="mk-display mt-6 text-4xl text-slate-950 sm:text-6xl lg:text-[4.25rem]">
              {t(heroData.title)}
            </h1>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              {t(heroData.subtitle)}
            </p>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="mt-8 flex flex-col items-center gap-3">
              <InlineEmailCapture inputId="hero-email" source="hero" />
              <p className="text-xs text-slate-500">{t(heroData.trialNote)}</p>
            </div>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-600">
              {[
                heroData.leftCard.eyebrow,
                heroData.rightCard.eyebrow,
                solutionsData.tabs.operations,
              ].map((item) => (
                <span
                  key={item.en}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-1.5 shadow-2xs"
                >
                  <Check className="size-3.5 text-teal-600" />
                  {t(item)}
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

export function HeroShowcase() {
  const { t } = useLang();
  const [activeSide, setActiveSide] = useState<ClinicSide>("operations");

  return (
    <section className="border-b border-slate-200/70 bg-white py-12 md:py-14">
      <Container>
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          {(["operations", "doctors"] as const).map((side) => {
            const card = side === "operations" ? heroData.leftCard : heroData.rightCard;
            const isSelected = activeSide === side;
            return (
              <button
                key={side}
                type="button"
                onClick={() => setActiveSide(side)}
                className={cn(
                  "rounded-2xl border px-5 py-3.5 text-start transition-all duration-200",
                  isSelected
                    ? "border-teal-500 bg-teal-50/40 shadow-sm"
                    : "border-slate-200/80 bg-slate-50/50 hover:bg-slate-50",
                )}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{t(card.eyebrow)}</p>
                <p className="mt-0.5 text-base font-semibold text-slate-950">{t(card.title)}</p>
              </button>
            );
          })}
        </div>
        <HeroDualPreview activeSide={activeSide} />
      </Container>
    </section>
  );
}

export function Solutions() {
  const { t } = useLang();
  const [side, setSide] = useState<ClinicSide>("operations");
  const cards = solutionsData.cards[side];

  return (
    <section id="solutions" className="relative bg-white py-12 md:py-16">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="mk-title text-3xl text-slate-950 sm:text-5xl">{t(solutionsData.title)}</h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">{t(solutionsData.subtitle)}</p>

          <div className="mt-8 inline-flex rounded-full border border-slate-200 bg-slate-100 p-1">
            {(["operations", "doctors"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSide(key)}
                className={cn(
                  "rounded-full px-5 py-2.5 text-sm font-semibold transition-all",
                  side === key
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-900",
                )}
              >
                {t(solutionsData.tabs[key])}
              </button>
            ))}
          </div>
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div
            key={side}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="mt-8 grid gap-5 md:grid-cols-6"
          >
            {cards.map((card, i) => (
              <motion.div
                key={card.title.en}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                whileHover={{ y: -4 }}
                className={cn(
                  "flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs transition-shadow hover:border-teal-200 hover:shadow-lg hover:shadow-teal-950/5 sm:p-7",
                  card.wide ? "md:col-span-3" : "md:col-span-2",
                )}
              >
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-slate-950">{t(card.title)}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{t(card.desc)}</p>
                </div>
                <BentoPreview kind={card.kind} />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </Container>
    </section>
  );
}

export function StatsStrip() {
  const { t } = useLang();

  return (
    <section className="mk-dark relative overflow-hidden py-10 md:py-14">
      <Container>
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {statsStripData.map((stat, i) => (
            <Reveal key={stat.label.en} delay={i * 0.06} className="text-center md:text-start">
              <p className="mk-display text-4xl text-teal-400 sm:text-5xl">{stat.value}</p>
              <p className="mt-2 text-sm text-[#a8b7d0]">{t(stat.label)}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function Overview() {
  const { t } = useLang();

  return (
    <section id="platform" className="mk-canvas relative py-12 md:py-16">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="mk-title text-3xl text-slate-950 sm:text-5xl">{t(overviewData.title)}</h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">{t(overviewData.subtitle)}</p>
        </Reveal>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {overviewData.cards.map((card, i) => (
            <motion.div
              key={card.title.en}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              whileHover={{ y: -4 }}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs transition-shadow hover:border-teal-200 hover:shadow-lg hover:shadow-teal-950/5 sm:p-7"
            >
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-slate-950">{t(card.title)}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{t(card.desc)}</p>
              </div>
              <OverviewCardPreview kind={card.kind} />
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function Walkthrough() {
  const { t } = useLang();
  const [chapter, setChapter] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setChapter((prev) => (prev + 1) % walkthroughData.chapters.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [playing]);

  return (
    <section id="demo" className="relative bg-white py-12 md:py-16">
      <Container>
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <Reveal className="max-w-2xl">
            <h2 className="mk-title text-3xl text-slate-950 sm:text-5xl">{t(walkthroughData.title)}</h2>
            <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">{t(walkthroughData.subtitle)}</p>
          </Reveal>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {playing ? "Pause" : "Play"}
          </button>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {walkthroughData.chapters.map((ch, idx) => {
            const active = idx === chapter;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setChapter(idx);
                  setPlaying(false);
                }}
                className={cn(
                  "rounded-2xl border p-4 text-start transition-all duration-200",
                  active
                    ? "border-teal-500 bg-teal-50/70 shadow-xs"
                    : "border-slate-200 bg-white hover:border-slate-300",
                )}
              >
                <span className={cn("text-xs font-semibold", active ? "text-teal-700" : "text-slate-400")}>
                  {t(ch.step)}
                </span>
                <p className="mt-1 text-sm font-semibold text-slate-950">{t(ch.title)}</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">{t(ch.desc)}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={chapter}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
            >
              <WalkthroughStage chapterIndex={chapter} />
            </motion.div>
          </AnimatePresence>
        </div>
      </Container>
    </section>
  );
}

export function Foundation() {
  const { t } = useLang();

  return (
    <section id="foundation" className="mk-dark relative overflow-hidden py-12 md:py-16">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="mk-title text-3xl text-white sm:text-5xl">{t(foundationData.title)}</h2>
          <p className="mt-4 text-base leading-7 text-[#a8b7d0] sm:text-lg">{t(foundationData.subtitle)}</p>
        </Reveal>

        <div className="mt-8 grid gap-5 md:grid-cols-6">
          {foundationData.cards.map((card, i) => (
            <motion.div
              key={card.title.en}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: i * 0.06 }}
              whileHover={{ y: -4 }}
              className={cn(
                "flex flex-col justify-between rounded-3xl border border-white/10 bg-[#0d1628] p-6 transition-colors hover:border-teal-400/35 sm:p-7",
                card.wide ? "md:col-span-3" : "md:col-span-2",
              )}
            >
              <div>
                <h3 className="text-xl font-semibold text-white">{t(card.title)}</h3>
                <p className="mt-2 text-sm leading-6 text-[#a8b7d0]">{t(card.desc)}</p>
              </div>

              <div dir="ltr" className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left">
                {card.kind === "analytics" && (
                  <div className="space-y-2.5">
                    {[
                      { name: "Dermatology Consults", pct: "84%", val: "$3,420" },
                      { name: "Cardiology & ECG", pct: "62%", val: "$2,890" },
                      { name: "Video Follow-ups", pct: "48%", val: "$1,540" },
                    ].map((row) => (
                      <div key={row.name}>
                        <div className="flex justify-between text-xs text-slate-300">
                          <span>{row.name}</span>
                          <span className="font-semibold text-teal-400">{row.val}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div className="h-full rounded-full bg-teal-400" style={{ width: row.pct }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {card.kind === "patients" && (
                  <div className="space-y-2 text-xs">
                    {[
                      { init: "A", name: "Amal Al-Harbi", visits: "12 visits" },
                      { init: "O", name: "Omar Al-Qahtani", visits: "8 visits" },
                      { init: "L", name: "Lina Mansoor", visits: "5 visits" },
                    ].map((p) => (
                      <div key={p.name} className="flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-2">
                        <div className="flex items-center gap-2.5">
                          <span className="grid size-6 place-items-center rounded-full bg-teal-500/20 text-[10px] font-semibold text-teal-300">
                            {p.init}
                          </span>
                          <span className="font-medium text-white">{p.name}</span>
                        </div>
                        <span className="text-slate-400">{p.visits}</span>
                      </div>
                    ))}
                  </div>
                )}

                {card.kind === "bilingual" && (
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="inline-flex items-center gap-2">
                      <Globe className="size-4 text-teal-400" />
                      English · العربية (RTL)
                    </span>
                    <span className="rounded-full bg-teal-500/20 px-2.5 py-0.5 font-semibold text-teal-300">
                      Instant
                    </span>
                  </div>
                )}

                {card.kind === "audit" && (
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="inline-flex items-center gap-2">
                      <LockKeyhole className="size-4 text-teal-400" />
                      Slot rescheduled · 10:14 AM
                    </span>
                    <span className="text-slate-400">Logged</span>
                  </div>
                )}

                {card.kind === "tax" && (
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="inline-flex items-center gap-2">
                      <Receipt className="size-4 text-teal-400" />
                      VAT / Tax Invoice #4821
                    </span>
                    <span className="font-semibold text-teal-400">Auto PDF</span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function UseCases() {
  const { t } = useLang();
  const [selected, setSelected] = useState(0);
  const current = useCasesData.items[selected];

  return (
    <section id="use-cases" className="mk-canvas py-12 md:py-16">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="mk-title text-3xl text-slate-950 sm:text-5xl">{t(useCasesData.title)}</h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">{t(useCasesData.subtitle)}</p>
        </Reveal>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {useCasesData.items.map((item, idx) => {
              const active = idx === selected;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(idx)}
                  className={cn(
                    "w-full rounded-2xl border p-5 text-start transition-all duration-200",
                    active
                      ? "border-teal-500 bg-white shadow-md shadow-teal-950/5"
                      : "border-slate-200/80 bg-white/60 hover:bg-white",
                  )}
                >
                  <h3 className="text-base font-semibold text-slate-950">{t(item.title)}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{t(item.desc)}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                dir="ltr"
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Clinic Scenario</p>
                    <p className="mt-1 text-lg font-semibold text-slate-950">{current.doctor}</p>
                  </div>
                  <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800">
                    Active Schedule
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3">
                  {current.stats.map((s) => (
                    <div key={s.label.en} className="rounded-2xl bg-slate-50 p-4">
                      <p className="text-xs text-slate-500">{t(s.label)}</p>
                      <p className="mt-1 text-2xl font-semibold text-slate-950">{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 space-y-2.5">
                  {current.slots.map((slot) => (
                    <div
                      key={slot}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 px-4 py-3 text-sm"
                    >
                      <span className="font-medium text-slate-800">{slot}</span>
                      <CheckCircle2 className="size-4 text-teal-600" />
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Container>
    </section>
  );
}

export function Integrations() {
  const { t } = useLang();

  return (
    <section id="integrations" className="bg-white py-12 md:py-16">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="mk-title text-3xl text-slate-950 sm:text-5xl">{t(integrationsData.title)}</h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">{t(integrationsData.subtitle)}</p>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {integrationsData.groups.map((group, idx) => (
            <Reveal
              key={group.heading.en}
              delay={idx * 0.08}
              className="rounded-3xl border border-slate-200/90 bg-slate-50/60 p-6 sm:p-8"
            >
              <h3 className="text-lg font-semibold text-slate-950">{t(group.heading)}</h3>
              <div className="mt-5 space-y-3">
                {group.items.map((item) => (
                  <motion.div
                    key={typeof item.name === "string" ? item.name : item.name.en}
                    whileHover={{ x: 4 }}
                    transition={{ duration: 0.15 }}
                    className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-xl bg-teal-50 text-xs font-bold text-teal-700 ring-1 ring-teal-200/80">
                        {item.code}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-950">
                          {typeof item.name === "string" ? item.name : t(item.name)}
                        </p>
                        <p className="text-xs text-slate-500">{t(item.badge)}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700">
                      Ready
                    </span>
                  </motion.div>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function Pricing() {
  const { t } = useLang();
  const [annual, setAnnual] = useState(true);

  return (
    <section id="pricing" className="mk-canvas py-12 md:py-16">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="mk-title text-3xl text-slate-950 sm:text-5xl">{t(pricingData.title)}</h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">{t(pricingData.subtitle)}</p>

          <div className="mt-8 inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={cn(
                "rounded-full px-5 py-2 text-sm font-semibold transition-all",
                !annual ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-950",
              )}
            >
              {t(pricingData.billing.monthly)}
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={cn(
                "rounded-full px-5 py-2 text-sm font-semibold transition-all",
                annual ? "bg-teal-600 text-white" : "text-slate-600 hover:text-slate-950",
              )}
            >
              {t(pricingData.billing.annual)}
            </button>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {pricingData.plans.map((plan, i) => {
            const price = annual
              ? typeof plan.annualPrice === "string"
                ? plan.annualPrice
                : t(plan.annualPrice)
              : typeof plan.monthlyPrice === "string"
                ? plan.monthlyPrice
                : t(plan.monthlyPrice);
            const isCustom = price === "Custom" || price === "مخصص";

            return (
              <motion.div
                key={plan.name.en}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                whileHover={{ y: -5 }}
                className={cn(
                  "relative flex flex-col justify-between rounded-3xl border p-7 transition-shadow sm:p-8",
                  plan.recommended
                    ? "border-teal-500 bg-white shadow-xl shadow-teal-950/10 ring-1 ring-teal-500/30"
                    : "border-slate-200 bg-white shadow-xs hover:shadow-lg",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-semibold text-slate-950">{t(plan.name)}</h3>
                    {plan.recommended && plan.badge && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800">
                        <Sparkles className="size-3" /> {t(plan.badge)}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{t(plan.desc)}</p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="mk-display text-4xl text-slate-950">{price}</span>
                    {!isCustom && <span className="text-sm text-slate-500">/mo</span>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{t(plan.annualNote)}</p>

                  <ul className="mt-7 space-y-3 border-t border-slate-100 pt-6">
                    {plan.features.map((feat) => (
                      <li key={feat.en} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <Check className="mt-0.5 size-4 shrink-0 text-teal-600" />
                        <span>{t(feat)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <Link
                    href="/demo"
                    className={cn(
                      "mk-btn-pill h-12 w-full text-sm",
                      plan.recommended
                        ? "mk-btn-emerald"
                        : "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50",
                    )}
                  >
                    {t(plan.cta)}
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

export function VideoShowcase() {
  const { t } = useLang();

  return (
    <section id="product-film" className="border-y border-slate-200/70 bg-white py-12 md:py-16">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
            <Play className="size-3.5 fill-current text-teal-600" />
            {t(videoShowcaseData.badge)}
          </span>
          <h2 className="mk-title mt-4 text-3xl text-slate-950 sm:text-5xl">{t(videoShowcaseData.title)}</h2>
          <p className="mt-3 text-base leading-7 text-slate-600 sm:text-lg">{t(videoShowcaseData.subtitle)}</p>
        </Reveal>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-8 max-w-5xl"
        >
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/80 p-2.5 shadow-xl shadow-slate-900/5 sm:p-3.5">
            <div dir="ltr" className="flex items-center justify-between px-3 pb-2.5 pt-1 text-xs text-slate-500">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-rose-400" />
                <span className="size-2.5 rounded-full bg-amber-400" />
                <span className="size-2.5 rounded-full bg-teal-500" />
              </div>
              <span className="font-semibold text-slate-700">{t(videoShowcaseData.caption)}</span>
              <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-semibold text-teal-800">
                HD
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900">
              <video
                src="/Clinic_management_software_video%E2%80%A6_04d98117.mp4"
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full object-cover"
              />
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}

export function Faq() {
  const { t } = useLang();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-white py-12 md:py-16">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="mk-title text-3xl text-slate-950 sm:text-5xl">{t(faqData.title)}</h2>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">{t(faqData.subtitle)}</p>
        </Reveal>

        <div className="mx-auto mt-8 max-w-3xl divide-y divide-slate-200 border-y border-slate-200">
          {faqData.items.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q.en}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-5 text-start"
                >
                  <span className="text-base font-semibold text-slate-950 sm:text-lg">{t(item.q)}</span>
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-600 transition-transform duration-200",
                      isOpen && "rotate-45 border-teal-500 bg-teal-50 text-teal-700",
                    )}
                  >
                    <Plus className="size-4" />
                  </span>
                </button>
                <div
                  className={cn(
                    "grid transition-[grid-template-rows] duration-200",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="pb-5 text-sm leading-7 text-slate-600 sm:text-base">{t(item.a)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

export function FinalCta() {
  const { t } = useLang();

  return (
    <section className="bg-white pb-12 md:pb-16">
      <Container>
        <Reveal className="mk-dark relative overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-12 sm:py-14">
          <div aria-hidden="true" className="mk-hero-glow-emerald pointer-events-none absolute -inset-12 -z-10 opacity-85" />
          <h2 className="mk-title mx-auto max-w-2xl text-3xl text-white sm:text-5xl">{t(finalCtaData.title)}</h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-[#a8b7d0] sm:text-lg">{t(finalCtaData.subtitle)}</p>
          <div className="mt-8 flex justify-center">
            <InlineEmailCapture inputId="final-email" source="cta" />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

export function ContactSection() {
  const { t, lang } = useLang();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [clinic, setClinic] = useState("");
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function toggleFeature(id: string) {
    setSelectedFeatures((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    if (error) setError(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedFeatures.length === 0) {
      setError("Please select at least one clinic feature or topic.");
      return;
    }

    setError(null);
    setStatus("sending");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          clinic,
          features: selectedFeatures,
          message,
          language: lang,
        }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error || "Could not send message. Please try again.");
        setStatus("idle");
        return;
      }

      setStatus("sent");
      setName("");
      setEmail("");
      setClinic("");
      setSelectedFeatures([]);
      setMessage("");
    } catch {
      setError("Network error. Please try again.");
      setStatus("idle");
    }
  }

  return (
    <section id="contact" className="mk-canvas py-12 md:py-16">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <h2 className="mk-title text-4xl text-slate-950 sm:text-5xl">{t(contactData.title)}</h2>
            <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">{t(contactData.subtitle)}</p>

            <div className="mt-8 space-y-5 text-sm">
              <div className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-teal-700 ring-1 ring-slate-200">
                  <Mail className="size-4" />
                </span>
                <div>
                  <p className="font-semibold text-slate-900">{t(contactData.labels.email)}</p>
                  <a href={`mailto:${brand.email}`} dir="ltr" className="text-slate-600 hover:text-teal-700">
                    {brand.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-teal-700 ring-1 ring-slate-200">
                  <Phone className="size-4" />
                </span>
                <div>
                  <p className="font-semibold text-slate-900">{t(contactData.labels.phone)}</p>
                  <a href={brand.phoneHref} dir="ltr" className="text-slate-600 hover:text-teal-700">
                    {brand.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-teal-700 ring-1 ring-slate-200">
                  <MapPin className="size-4" />
                </span>
                <div>
                  <p className="font-semibold text-slate-900">{t(contactData.labels.location)}</p>
                  <p dir="ltr" className="text-slate-600">
                    {brand.address.join(" ")}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-slate-200 pt-6">
              <Link
                href="/demo"
                className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                {t(contactData.labels.fullDemoLink)}
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            {status === "sent" ? (
              <div className="py-10 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-teal-100 text-teal-700">
                  <CheckCircle2 className="size-6" />
                </span>
                <h3 className="mt-4 text-xl font-semibold text-slate-950">{t(contactData.labels.successTitle)}</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{t(contactData.labels.successDesc)}</p>
                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  className="mk-btn-pill mk-btn-emerald mt-6 h-11 px-6 text-sm"
                >
                  {t(contactData.labels.sendAnother)}
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                      {t(contactData.labels.name)} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t(contactData.labels.namePlaceholder)}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-slate-700">
                      {t(contactData.labels.workEmail)} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t(contactData.labels.emailPlaceholder)}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-clinic" className="mb-1.5 block text-sm font-medium text-slate-700">
                    {t(contactData.labels.clinicName)}
                  </label>
                  <input
                    id="contact-clinic"
                    type="text"
                    value={clinic}
                    onChange={(e) => setClinic(e.target.value)}
                    placeholder={t(contactData.labels.clinicPlaceholder)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>

                <div ref={dropdownRef} className="relative">
                  <label htmlFor="contact-features-btn" className="mb-1.5 block text-sm font-medium text-slate-700">
                    {t(contactData.labels.subject)} <span className="text-rose-500">*</span>
                  </label>
                  <div
                    id="contact-features-btn"
                    role="button"
                    tabIndex={0}
                    onClick={() => setDropdownOpen((o) => !o)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setDropdownOpen((o) => !o);
                      }
                    }}
                    aria-expanded={dropdownOpen}
                    className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-start text-[15px] text-slate-900 transition-colors hover:bg-white focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  >
                    <div className="flex flex-1 flex-wrap items-center gap-1.5">
                      {selectedFeatures.length === 0 ? (
                        <span className="px-0.5 text-slate-400">{t(contactData.labels.subjectPlaceholder)}</span>
                      ) : (
                        selectedFeatures.map((featId) => {
                          const opt = contactFeatureOptions.find((o) => o.id === featId);
                          return (
                            <span
                              key={featId}
                              className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-teal-200/80"
                            >
                              {opt ? t(opt.label) : featId}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFeature(featId);
                                }}
                                aria-label={`Remove ${featId}`}
                                className="rounded-full p-0.5 hover:bg-teal-100"
                              >
                                <X className="size-3" />
                              </button>
                            </span>
                          );
                        })
                      )}
                    </div>
                    <ChevronDown className={cn("size-4 shrink-0 text-slate-500 transition-transform", dropdownOpen && "rotate-180")} />
                  </div>

                  {dropdownOpen && (
                    <div className="absolute z-30 mt-2 max-h-60 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10">
                      {contactFeatureOptions.map((opt) => {
                        const checked = selectedFeatures.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleFeature(opt.id)}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm transition-colors",
                              checked ? "bg-teal-50 font-medium text-teal-900" : "text-slate-700 hover:bg-slate-50",
                            )}
                          >
                            <span>{t(opt.label)}</span>
                            <span
                              className={cn(
                                "grid size-4 shrink-0 place-items-center rounded border",
                                checked
                                  ? "border-teal-600 bg-teal-600 text-white"
                                  : "border-slate-300 bg-white",
                              )}
                            >
                              {checked && <Check className="size-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-slate-700">
                    {t(contactData.labels.message)} <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t(contactData.labels.messagePlaceholder)}
                    className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>

                {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="mk-btn-pill mk-btn-emerald h-12 w-full text-sm disabled:pointer-events-none disabled:opacity-60"
                >
                  {status === "sending" && <Loader2 className="size-4 animate-spin" />}
                  {status === "sending" ? t(contactData.labels.sending) : t(contactData.labels.submit)}
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
