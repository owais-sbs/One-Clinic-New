"use client";

import Link from "next/link";
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { useLang } from "@/lib/marketing/i18n";
import { brand, footerContent as fc, ui } from "@/lib/marketing/content";
import { Brand } from "./brand";
import { Container } from "./primitives";
const exploreLinks = [
  { href: "/#solutions", label: ui.nav.solutions },
  { href: "/#platform", label: ui.nav.platform },
  { href: "/#demo", label: ui.nav.howItWorks },
  { href: "/#pricing", label: ui.nav.pricing },
  { href: "/#faq", label: ui.nav.faq },
  { href: "/demo", label: ui.nav.bookDemo },
];

const socials = [
  { href: brand.social.linkedin, label: "LinkedIn", icon: Linkedin },
  { href: brand.social.facebook, label: "Facebook", icon: Facebook },
  { href: brand.social.instagram, label: "Instagram", icon: Instagram },
];

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-base !text-white/80 rtl:text-lg">{children}</h3>;
}

export function SiteFooter() {
  const { t } = useLang();
  const year = new Date().getFullYear();

  return (
    <footer className="relative isolate overflow-hidden border-t border-white/10 bg-[#0f2936] text-slate-300">
      <div aria-hidden="true" className="mk-grid-bg-dark absolute inset-0 -z-10 opacity-30" />

      <Container className="py-16">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Brand tone="light" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">{t(fc.blurb)}</p>
            <ul className="mt-6 flex items-center gap-3">
              {socials.map(({ href, label, icon: Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid size-11 place-items-center rounded-full text-slate-300 ring-1 ring-white/15 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <Icon className="size-[18px]" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <ColumnTitle>{t(fc.explore)}</ColumnTitle>
            <ul className="mt-5 space-y-3">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-slate-400 transition-colors hover:text-white">
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <ColumnTitle>{t(fc.getInTouch)}</ColumnTitle>
            <ul className="mt-5 space-y-4 text-sm">
              <li className="flex items-start gap-3 text-slate-300">
                <MapPin className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden="true" />
                <address className="not-italic leading-relaxed" dir="ltr">
                  {brand.address.map((line) => (
                    <span key={line} className="block rtl:text-end">
                      {line}
                    </span>
                  ))}
                </address>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
                <a href={`mailto:${brand.email}`} dir="ltr" className="font-medium text-white hover:text-emerald-300">
                  {brand.email}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
                <a href={brand.phoneHref} dir="ltr" className="font-medium text-white hover:text-emerald-300">
                  {brand.phone}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-5 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-500">
            © {year} {t(brand.name)} {t(fc.by)}{" "}
            <a
              href={brand.companyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-200 underline-offset-4 transition-colors hover:text-emerald-300 hover:underline"
            >
              {brand.company}
            </a>
            . {t(fc.rights)}
          </p>
        </div>
      </Container>
    </footer>
  );
}
