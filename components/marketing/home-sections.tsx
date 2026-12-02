"use client";

import { Check, Plus } from "lucide-react";
import { useLang } from "@/lib/marketing/i18n";
import {
  brand,
  ctaSection,
  faqSection,
  features,
  featuresSection,
  hero,
  platformSection,
  ui,
  workflow,
} from "@/lib/marketing/content";
import { cn } from "@/lib/utils";
import { Container, Eyebrow, LinkButton, Reveal, SectionHeading } from "./primitives";
import { AdminDashboardMock, DoctorMock } from "./mocks";

export function Hero() {
  const { t } = useLang();
  return (
    <section className="mk-hero-bg relative isolate overflow-hidden">
      <div aria-hidden="true" className="mk-grid-bg-dark absolute inset-0 -z-10 opacity-60" />

      <Container className="pt-20 sm:pt-24">
        <div className="mx-auto max-w-4xl text-center">
          <Reveal y={12}>
            <span className="inline-flex items-center gap-2.5 rounded-full bg-white/[0.07] py-1.5 pe-4 ps-1.5 text-xs font-medium text-slate-200 ring-1 ring-white/15 backdrop-blur sm:text-sm">
              <span className="rounded-full bg-[#2CBFAE] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#04161b] rtl:text-[11px] rtl:tracking-normal">
                {t(brand.name)}
              </span>
              {t(hero.badge)}
            </span>
          </Reveal>

          <Reveal delay={0.05}>
            <h1 className="mk-heading mt-7 text-[2.5rem] !text-white sm:text-6xl lg:text-[4.25rem] lg:leading-[1.04]">
              {t(hero.title)}
            </h1>
          </Reveal>

          <Reveal delay={0.1}>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {t(hero.subtitle)}
            </p>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <LinkButton href="/demo" variant="teal" size="lg" arrow>
                {t(hero.primaryCta)}
              </LinkButton>
              <LinkButton href="/#features" variant="outlineLight" size="lg">
                {t(hero.secondaryCta)}
              </LinkButton>
            </div>
          </Reveal>
        </div>

        {/* Product preview that emerges from the hero */}
        <Reveal delay={0.25} y={40} className="relative mx-auto mt-14 max-w-5xl">
          <div
            aria-hidden="true"
            className="absolute inset-x-10 top-6 -z-10 h-72 rounded-full bg-teal-400/25 blur-3xl"
          />
          <div className="mk-fade-bottom max-h-[440px] overflow-hidden rounded-t-2xl">
            <AdminDashboardMock className="!shadow-black/40 ring-white/10" />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

export function Features() {
  const { t } = useLang();
  return (
    <section id="features" className="scroll-mt-20 bg-white py-20 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={featuresSection.eyebrow} title={featuresSection.title} desc={featuresSection.desc} />
        </Reveal>

        <ul className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-[#dcebe7] bg-[#dcebe7] sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <li key={f.id} className="bg-white">
              <Reveal delay={(i % 4) * 0.05} y={14} className="h-full">
                <div className="group h-full p-7 transition-colors hover:bg-[#f3faf8]">
                  <span className="grid size-11 place-items-center rounded-xl bg-[#04161b] text-[#2CBFAE] transition-transform duration-300 group-hover:scale-105">
                    <f.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg text-slate-900">{t(f.name)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(f.desc)}</p>
                </div>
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
    <section id="platform" className="scroll-mt-20 bg-[#f3faf8] py-20 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={platformSection.eyebrow} title={platformSection.title} />
        </Reveal>

        <div className="mt-16 space-y-20 sm:space-y-28">
          {platformSection.items.map((item, i) => (
            <div key={item.id} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <Reveal className={cn(i % 2 === 1 && "lg:order-2")}>
                <Eyebrow>
                  {t(item.name)}
                </Eyebrow>
                <h3 className="mk-heading mt-4 text-2xl !font-medium text-[#04161b] sm:text-3xl">{t(item.title)}</h3>
                <p className="mt-4 text-base leading-relaxed text-slate-600">{t(item.desc)}</p>
                <ul className="mt-6 space-y-3">
                  {item.points.map((p) => (
                    <li key={p.en} className="flex items-start gap-3 text-[15px] text-slate-700">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#2CBFAE]/20 text-teal-700">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                      {t(p)}
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={0.1} className={cn(i % 2 === 1 && "lg:order-1")}>
                {item.id === "admin" ? <AdminDashboardMock /> : <DoctorMock />}
                <p className="mt-3 text-center text-xs text-slate-400">{t(ui.illustrative)}</p>
              </Reveal>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function Workflow() {
  const { t } = useLang();
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-white py-20 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={workflow.eyebrow} title={workflow.title} />
        </Reveal>

        <ol className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {workflow.steps.map((s, i) => (
            <li key={s.title.en}>
              <Reveal delay={i * 0.06} y={14}>
                <div className="flex items-center gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#04161b] text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  {i < workflow.steps.length - 1 && (
                    <span aria-hidden="true" className="hidden h-px flex-1 bg-[#dcebe7] lg:block" />
                  )}
                </div>
                <h3 className="mt-5 text-lg text-slate-900">{t(s.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(s.desc)}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

export function Faq() {
  const { t } = useLang();
  return (
    <section id="faq" className="scroll-mt-20 bg-[#f3faf8] py-20 sm:py-28">
      <Container className="max-w-3xl">
        <Reveal>
          <SectionHeading eyebrow={faqSection.eyebrow} title={faqSection.title} />
        </Reveal>
        <Reveal delay={0.05} className="mt-12">
          <div className="divide-y divide-[#dcebe7] rounded-2xl border border-[#dcebe7] bg-white">
            {faqSection.items.map((item) => (
              <details key={item.q.en} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-start text-base font-medium text-slate-900 outline-none focus-visible:text-teal-700">
                  {t(item.q)}
                  <Plus className="size-5 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-45" />
                </summary>
                <p className="mt-3 pe-8 text-[15px] leading-relaxed text-slate-600">{t(item.a)}</p>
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
    <section className="bg-white px-4 pb-20 sm:px-6 sm:pb-28 lg:px-8">
      <Reveal>
        <div className="mk-hero-bg relative isolate mx-auto max-w-5xl overflow-hidden rounded-[2rem] px-6 py-16 text-center sm:px-12 sm:py-20">
          <div aria-hidden="true" className="mk-grid-bg-dark absolute inset-0 -z-10 opacity-60" />
          <h2 className="mk-heading mx-auto max-w-2xl text-3xl !text-white sm:text-5xl sm:leading-[1.1]">
            {t(ctaSection.title)}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-slate-300 sm:text-lg">{t(ctaSection.desc)}</p>
          <div className="mt-8 flex justify-center">
            <LinkButton href="/demo" variant="teal" size="lg" arrow>
              {t(ctaSection.button)}
            </LinkButton>
          </div>
        </div>
      </Reveal>
    </section>
  );
}