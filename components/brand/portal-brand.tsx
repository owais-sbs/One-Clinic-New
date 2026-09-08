import { cn } from "@/lib/utils";
import { BRAND_LOGO_SRC } from "./logo";

interface PortalBrandProps {
  className?: string;
  logoHeight?: number;
}

/** Header logo — image only, no tagline */
export function PortalBrand({ className, logoHeight = 110 }: PortalBrandProps) {
  return (
    <img
      src={BRAND_LOGO_SRC}
      alt="One Clinic"
      className={cn("h-auto w-auto max-w-[280px] shrink-0 object-contain", className)}
      style={{ height: logoHeight, minHeight: logoHeight }}
    />
  );
}
