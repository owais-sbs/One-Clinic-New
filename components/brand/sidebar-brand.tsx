import { cn } from "@/lib/utils";
import { BRAND_LOGO_SRC } from "./logo";

interface SidebarBrandProps {
  className?: string;
}

export function SidebarBrand({ className }: SidebarBrandProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center border-b border-border/60 px-4 py-4",
        className,
      )}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt="One Clinic"
        className="block h-[72px] w-full max-w-[200px] object-contain object-left"
      />
    </div>
  );
}
