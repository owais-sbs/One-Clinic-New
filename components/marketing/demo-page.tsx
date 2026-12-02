"use client";

import { Check } from "lucide-react";
import { useLang } from "@/lib/marketing/i18n";
import { demoPage } from "@/lib/marketing/content";
import { Container, Eyebrow } from "./primitives";
import { DemoRequestForm } from "./demo-form";

export function DemoSection() {
  const { t } = useLang();
  return (
    <section className="relative isolate overflow-hidden bg-[#f3faf8] py-16 sm:py-24">
      <div aria-hidden="true" className="mk-grid-bg absolute inset-0 -z-10" />
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5 lg:pt-6">
            <Eyebrow>{t(demoPage.eyebrow)}</Eyebrow>
            <h1 className="mk-heading mt-4 text-4xl !text-[#04161b] sm:text-5xl sm:leading-[1.08]">{t(demoPage.title)}</h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">{t(demoPage.desc)}</p>

            <div className="mt-10">
              <h2 className="text-sm !font-semibold text-slate-900">{t(demoPage.expectTitle)}</h2>
              <ul className="mt-4 space-y-3">
                {demoPage.expect.map((item) => (
                  <li key={item.en} className="flex items-start gap-3 text-[15px] text-slate-700">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#2CBFAE]/20 text-teal-700">
                      <Check className="size-3.5" aria-hidden="true" />
                    </span>
                    {t(item)}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="relative lg:col-span-7">
            <div className="rounded-3xl border border-[#dcebe7] bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
              <DemoRequestForm />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
