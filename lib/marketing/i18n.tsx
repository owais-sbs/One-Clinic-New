"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { LANG_COOKIE, LANG_META, type L, type Lang } from "./lang";

type LanguageContextValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  /** Resolve a bilingual string for the active language. */
  t: (value: L) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

type LanguageProviderProps = {
  initialLang: Lang;
  /** next/font variable class names that must wrap the whole site. */
  fontClassName?: string;
  children: ReactNode;
};

export function LanguageProvider({ initialLang, fontClassName, children }: LanguageProviderProps) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const dir = LANG_META[lang].dir;

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "ar" : "en");
  }, [lang, setLang]);

  // Keep <html lang/dir> in sync while the marketing site is mounted (scrollbar side, a11y, SEO tools).
  useEffect(() => {
    const root = document.documentElement;
    const previousLang = root.lang;
    const previousDir = root.dir;
    root.lang = lang;
    root.dir = dir;
    return () => {
      root.lang = previousLang || "en";
      root.dir = previousDir || "ltr";
    };
  }, [lang, dir]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dir,
      isRtl: dir === "rtl",
      setLang,
      toggleLang,
      t: (v: L) => v[lang],
    }),
    [lang, dir, setLang, toggleLang],
  );

  return (
    <LanguageContext.Provider value={value}>
      <div
        dir={dir}
        lang={lang}
        className={cn("mk-root min-h-screen bg-white text-slate-600 antialiased", fontClassName)}
        style={{
          fontFamily:
            lang === "ar"
              ? "var(--font-arabic), var(--font-onest), var(--font-inter), system-ui, sans-serif"
              : "var(--font-onest), var(--font-inter), system-ui, sans-serif",
        }}
      >
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside <LanguageProvider>");
  return ctx;
}
