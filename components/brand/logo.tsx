import { cn } from "@/lib/utils";

export const BRAND_LOGO_SRC = "/og-removebg-preview.png";

interface LogoProps {
  className?: string;
  height?: number;
}

export function Logo({ className, height = 100 }: LogoProps) {
  const width = Math.round((690 / 362) * height);

  return (
    <img
      src={BRAND_LOGO_SRC}
      alt="One Clinic"
      width={width}
      height={height}
      decoding="async"
      className={cn("h-auto w-auto max-w-[220px] object-contain", className)}
      style={{ height, minHeight: height }}
    />
  );
}
