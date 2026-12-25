"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/marketing/i18n";
import { ui } from "@/lib/marketing/content";
import { Brand } from "./brand";
import { Container, LinkButton } from "./primitives";
import { LanguageSwitcher } from "./language-switcher";

const links = [
  { href: "/#solutions", label: ui.nav.solutions },
  { href: "/#platform", label: ui.nav.platform },
  { href: "/#demo", label: ui.nav.howItWorks },
  { href: "/#pricing", label: ui.nav.pricing },
  { href: "/#faq", label: ui.nav.faq },
];

export function SiteHeader() {
  const { t } = useLang();
  const pathname = usePathname();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const open = menuPath === pathname;
  const closeMenu = () => setMenuPath(null);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <Container className="flex h-[72px] items-center justify-between gap-4">
        <Brand tone="dark" showTagline={false} />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 outline-none transition-colors hover:bg-emerald-50 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              {t(link.label)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher tone="dark" className="hidden lg:inline-flex" />
          <Link
            href="/login"
            className="hidden rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 sm:inline-flex"
          >
            {t(ui.nav.login)}
          </Link>
          <LinkButton href="/demo" size="sm" className="hidden rounded-full bg-teal-600 hover:bg-teal-700 sm:inline-flex">
            {t(ui.nav.bookDemo)}
          </LinkButton>
          <button
            type="button"
            onClick={() => setMenuPath(open ? null : pathname)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={t(ui.nav.menu)}
            className="grid size-10 place-items-center rounded-xl text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </Container>

      <div
        id="mobile-nav"
        className={cn(
          "grid bg-white transition-[grid-template-rows] duration-300 md:hidden",
          open ? "grid-rows-[1fr] border-t border-slate-100 shadow-xl" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <Container className="pb-6 pt-3">
            <div className="grid gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-xl px-3 py-3 text-sm font-medium text-slate-700 hover:bg-emerald-50"
                >
                  {t(link.label)}
                </Link>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-5">
              <LanguageSwitcher tone="dark" className="lg:hidden" />
              <Link
                href="/login"
                onClick={closeMenu}
                className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                {t(ui.nav.login)}
              </Link>
              <LinkButton href="/demo" size="sm" arrow>
                {t(ui.nav.bookDemo)}
              </LinkButton>
            </div>
          </Container>
        </div>
      </div>
    </header>
  );
}
