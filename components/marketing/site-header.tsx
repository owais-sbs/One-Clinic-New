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
  { href: "/#features", label: ui.nav.features },
  { href: "/#platform", label: ui.nav.platform },
  { href: "/#how-it-works", label: ui.nav.howItWorks },
  { href: "/#faq", label: ui.nav.faq },
];

export function SiteHeader() {
  const { t } = useLang();
  const pathname = usePathname();
  // The menu is "open" only for the path it was opened on, so navigating closes it automatically.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const open = menuPath === pathname;
  const closeMenu = () => setMenuPath(null);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
      <Container className="flex h-[68px] items-center justify-between gap-4">
        <Brand tone="dark" showTagline={false} />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium text-slate-600 outline-none transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-500"
            >
              {t(link.label)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher tone="dark" className="hidden sm:inline-flex" />
          <LinkButton href="/demo" size="sm" className="hidden sm:inline-flex">
            {t(ui.nav.bookDemo)}
          </LinkButton>
          <button
            type="button"
            onClick={() => setMenuPath(open ? null : pathname)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={t(ui.nav.menu)}
            className="grid size-10 place-items-center rounded-full text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-100 md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </Container>

      {/* Mobile navigation */}
      <div
        id="mobile-nav"
        className={cn(
          "grid bg-white transition-[grid-template-rows] duration-300 md:hidden",
          open ? "grid-rows-[1fr] border-t border-slate-100 shadow-xl" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <Container className="pb-5 pt-2">
            <div className="grid gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-xl px-2 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t(link.label)}
                </Link>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <LanguageSwitcher className="sm:hidden" />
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
