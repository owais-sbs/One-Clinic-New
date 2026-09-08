import Link from "next/link";
import { HelpCircle, Sun, Menu, Mail } from "lucide-react";
import { PortalBrand } from "./portal-brand";

export function PortalHeader() {
  return (
    <header className="relative z-20 flex items-center justify-between px-6 py-4 lg:px-10 animate-portal-fade-in">
      <Link href="/appointment" className="shrink-0">
        <PortalBrand logoHeight={120} />
      </Link>
      <nav className="flex items-center gap-2 sm:gap-4">
        <a
          href="mailto:info@oneclinic.org?subject=One%20Clinic%20Help"
          className="flex items-center gap-1.5 rounded-full border border-border/60 bg-white/80 px-3 py-1.5 text-xs font-medium text-text-secondary shadow-sm transition-colors hover:border-primary/30 hover:text-primary sm:text-sm sm:px-4 sm:py-2"
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          <span>Help</span>
        </a>
        <a
          href="mailto:info@oneclinic.org?subject=One%20Clinic%20Contact"
          className="flex items-center gap-1.5 rounded-full border border-border/60 bg-white/80 px-3 py-1.5 text-xs font-medium text-text-secondary shadow-sm transition-colors hover:border-primary/30 hover:text-primary sm:text-sm sm:px-4 sm:py-2"
        >
          <Mail className="h-4 w-4 shrink-0" />
          <span className="hidden xs:inline sm:inline">Contact</span>
        </a>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-white/80 text-text-muted shadow-sm transition-colors hover:text-primary"
          aria-label="Theme"
        >
          <Sun className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-white/80 text-text-muted shadow-sm transition-colors hover:text-primary lg:hidden"
          aria-label="Menu"
        >
          <Menu className="h-4 w-4" />
        </button>
      </nav>
    </header>
  );
}
