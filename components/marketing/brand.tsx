"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/marketing/i18n";
import { brand } from "@/lib/marketing/content";

/** The One Clinic "C+" mark, drawn inline so it stays crisp at any size. */
export function BrandMark({
  size = 36,
  onDark = false,
  className,
}: {
  size?: number;
  onDark?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect width="32" height="32" rx="9" fill={onDark ? "#ffffff" : "#24684f"} />
      <path
        d="M23 10.2a9 9 0 1 0 0 11.6"
        stroke={onDark ? "#24684f" : "#fff"}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M16 12.2v7.6M12.2 16h7.6"
        stroke={onDark ? "#24684f" : "#fff"}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Brand({
  tone = "dark",
  showTagline = true,
  className,
}: {
  tone?: "dark" | "light";
  showTagline?: boolean;
  className?: string;
}) {
  const { t } = useLang();
  const onDark = tone === "light";
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="One Clinic">
      <BrandMark size={34} onDark={onDark} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-[18px] font-semibold tracking-tight transition-colors rtl:tracking-normal",
            onDark ? "text-white" : "text-slate-900",
          )}
        >
          {t(brand.name)}
        </span>
        {showTagline && (
          <span
            className={cn(
              "mt-1 hidden text-[10px] font-medium uppercase tracking-[0.14em] transition-colors sm:block rtl:text-[11px] rtl:tracking-normal",
              onDark ? "text-slate-400" : "text-slate-500",
            )}
          >
            {t(brand.tagline)}
          </span>
        )}
      </span>
    </Link>
  );
}
