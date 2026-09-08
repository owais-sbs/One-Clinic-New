"use client";

import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardStatCardProps {
  title: string;
  value: string;
  subtitle?: React.ReactNode;
  icon: LucideIcon;
  iconClassName?: string;
  iconBgClassName?: string;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  destructive?: boolean;
}

/** KPI card — matches admin dashboard reference: title left, icon top-right, deep soft shadow */
export function DashboardStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClassName,
  iconBgClassName,
  onClick,
  className,
  style,
  destructive,
}: DashboardStatCardProps) {
  return (
    <div
      onClick={onClick}
      style={style}
      className={cn(
        "kpi-stat-card group relative cursor-pointer overflow-hidden rounded-xl border bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md",
        destructive ? "border-red-200/80" : "border-[#e8eceb]",
        onClick && "cursor-pointer",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-text-secondary leading-tight">{title}</p>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            iconBgClassName ?? "bg-slate-100",
          )}
        >
          <Icon className={cn("h-[18px] w-[18px]", iconClassName ?? "text-slate-700")} />
        </div>
      </div>

      <p className="mt-4 text-[2rem] font-bold leading-none tracking-tight text-text-primary">
        {value}
      </p>

      {subtitle && (
        <div className="mt-2 text-xs text-muted-foreground">{subtitle}</div>
      )}

      <div
        className="pointer-events-none absolute -bottom-10 -right-6 h-28 w-28 rounded-full bg-slate-900/[0.04] blur-2xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 h-16 w-24 bg-gradient-to-tl from-slate-900/[0.03] to-transparent rounded-tl-[2rem]"
        aria-hidden
      />
    </div>
  );
}
