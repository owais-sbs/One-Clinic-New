"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/marketing/i18n";
import type { L } from "@/lib/marketing/lang";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

/** Fade + slide-in when scrolled into view (respects reduced motion). */
export function Reveal({
  children,
  delay = 0,
  y = 20,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Small pill label that sits above a section heading. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  desc,
  align = "center",
  className,
}: {
  eyebrow?: L;
  title: L;
  desc?: L;
  align?: "center" | "start";
  className?: string;
}) {
  const { t } = useLang();
  return (
    <div className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "text-start", className)}>
      {eyebrow && <Eyebrow>{t(eyebrow)}</Eyebrow>}
      <h2 className="mk-heading mt-5 text-3xl text-slate-950 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
        {t(title)}
      </h2>
      {desc && <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">{t(desc)}</p>}
    </div>
  );
}

type Variant = "primary" | "secondary" | "light" | "outlineLight";

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-[#24684f] text-white shadow-[0_8px_24px_-8px_rgba(36,104,79,0.42)] ring-1 ring-inset ring-emerald-800/10 hover:bg-[#1d5742] hover:shadow-[0_10px_28px_-8px_rgba(36,104,79,0.48)]",
  secondary: "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300",
  light: "bg-white text-emerald-800 shadow-lg shadow-emerald-950/15 hover:bg-emerald-50",
  outlineLight: "border border-white/15 bg-white/[0.04] text-white backdrop-blur-sm hover:border-white/25 hover:bg-white/[0.09]",
};

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  arrow = false,
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const sizes = {
    sm: "h-9 px-4 text-sm",
    md: "h-11 px-5 text-sm",
    lg: "h-[52px] px-6 text-[15px]",
  } as const;
  return (
    <Link
      href={href}
      className={cn(
        "group/btn inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-all duration-200 outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/30",
        sizes[size],
        variantClasses[variant],
        className,
      )}
    >
      {children}
      {arrow && (
        <ArrowRight className="size-4 transition-transform duration-200 group-hover/btn:translate-x-0.5 rtl:rotate-180 rtl:group-hover/btn:-translate-x-0.5" />
      )}
    </Link>
  );
}

/** Browser-style chrome used to frame product previews. Always LTR (it's a UI preview). */
export function MockWindow({
  children,
  url = "app.oneclinic.org",
  className,
}: {
  children: ReactNode;
  url?: string;
  className?: string;
}) {
  return (
    <div
      dir="ltr"
      lang="en"
      className={cn(
        "overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-[0_24px_60px_-24px_rgba(15,23,42,0.20)] ring-1 ring-slate-900/5",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b border-slate-200/80 bg-[#f7f8f6] px-3 py-2.5 sm:px-4">
        <div className="flex gap-1.5">
          <span className="size-2 rounded-full bg-[#e7a49b]" />
          <span className="size-2 rounded-full bg-[#e9c779]" />
          <span className="size-2 rounded-full bg-[#81b69a]" />
        </div>
        <div className="mx-auto flex h-5 w-full max-w-[240px] items-center justify-center rounded-md bg-white px-3 text-[9px] text-slate-400 ring-1 ring-slate-200/80">
          {url}
        </div>
        <div className="w-9" />
      </div>
      {children}
    </div>
  );
}
