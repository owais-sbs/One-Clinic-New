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
  y = 24,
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
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Eyebrow({ children, invert }: { children: ReactNode; invert?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] rtl:text-[13px] rtl:tracking-normal",
        invert ? "text-teal-300" : "text-teal-700",
      )}
    >
      <span className={cn("h-px w-6", invert ? "bg-teal-300/70" : "bg-teal-600/60")} />
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  desc,
  align = "center",
  invert,
  className,
}: {
  eyebrow?: L;
  title: L;
  desc?: L;
  align?: "center" | "start";
  invert?: boolean;
  className?: string;
}) {
  const { t } = useLang();
  return (
    <div className={cn("max-w-3xl", align === "center" ? "mx-auto text-center" : "text-start", className)}>
      {eyebrow && <Eyebrow invert={invert}>{t(eyebrow)}</Eyebrow>}
      <h2
        className={cn(
          "mk-heading mt-4 text-3xl sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]",
          invert ? "!text-white" : "!text-[#04161b]",
        )}
      >
        {t(title)}
      </h2>
      {desc && (
        <p className={cn("mt-4 text-base leading-relaxed sm:text-[17px]", invert ? "text-slate-300" : "text-slate-600")}>
          {t(desc)}
        </p>
      )}
    </div>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "light" | "outlineLight" | "teal";

const variantClasses: Record<Variant, string> = {
  primary: "bg-[#04161b] text-white shadow-lg shadow-[#04161b]/15 hover:bg-[#0b2a31]",
  secondary: "bg-white text-slate-900 ring-1 ring-slate-200 shadow-sm hover:ring-slate-300 hover:bg-slate-50",
  ghost: "text-slate-700 hover:bg-slate-100",
  light: "bg-white text-[#04161b] shadow-lg shadow-black/10 hover:bg-slate-100",
  outlineLight: "text-white ring-1 ring-white/25 hover:bg-white/10",
  teal: "bg-[#2CBFAE] text-[#04161b] shadow-lg shadow-teal-500/20 hover:bg-[#4fd1c2]",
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
    lg: "h-12 px-7 text-base",
  } as const;
  const classes = cn(
    "group/btn inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-all duration-200 outline-none focus-visible:ring-4 focus-visible:ring-teal-500/30",
    sizes[size],
    variantClasses[variant],
    className,
  );
  const content = (
    <>
      {children}
      {arrow && (
        <ArrowRight className="size-4 transition-transform duration-200 group-hover/btn:translate-x-0.5 rtl:rotate-180 rtl:group-hover/btn:-translate-x-0.5" />
      )}
    </>
  );
  if (href.startsWith("mailto:")) {
    return (
      <a href={href} className={classes}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}

/** Browser-style chrome used to frame product previews. Always LTR (it's a UI screenshot). */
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
        "overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left shadow-2xl shadow-slate-900/10 ring-1 ring-slate-900/5",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-rose-300" />
          <span className="size-2.5 rounded-full bg-amber-300" />
          <span className="size-2.5 rounded-full bg-emerald-300" />
        </div>
        <div className="mx-auto flex h-6 w-full max-w-[260px] items-center justify-center rounded-md bg-white px-3 text-[11px] text-slate-400 ring-1 ring-slate-200/70">
          {url}
        </div>
        <div className="w-10" />
      </div>
      {children}
    </div>
  );
}
