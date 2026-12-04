"use client";

import { cn } from "@/lib/utils";
import { useLang } from "@/lib/marketing/i18n";
import { LANG_META } from "@/lib/marketing/lang";
import { ui } from "@/lib/marketing/content";

/** Segmented EN | العربية toggle. */
export function LanguageSwitcher({
  tone = "dark",
  className,
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  const { lang, setLang, t } = useLang();
  const options = ["en", "ar"] as const;

  return (
    <div
      role="group"
      aria-label={t(ui.nav.language)}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg p-0.5 text-xs font-semibold ring-1",
        tone === "dark" ? "bg-slate-100 ring-slate-200" : "bg-white/5 ring-white/15",
        className,
      )}
    >
      {options.map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            aria-pressed={active}
            lang={code}
            className={cn(
              "rounded-md px-3 py-1.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
              active
                ? tone === "dark"
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                  : "bg-white text-slate-900 shadow-sm"
                : tone === "dark"
                  ? "text-slate-500 hover:text-slate-900"
                  : "text-slate-300 hover:text-white",
            )}
          >
            {code === "en" ? "EN" : LANG_META.ar.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
