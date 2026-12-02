import { cookies, headers } from "next/headers";
import { IBM_Plex_Sans_Arabic, Onest } from "next/font/google";
import { LanguageProvider } from "@/lib/marketing/i18n";
import { LANG_COOKIE, isLang, type Lang } from "@/lib/marketing/lang";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
  display: "swap",
});

const arabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

async function resolveInitialLang(): Promise<Lang> {
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(saved)) return saved;

  // First visit: honour the browser's preferred language when it is Arabic.
  const accept = (await headers()).get("accept-language") ?? "";
  return /^\s*ar\b/i.test(accept) ? "ar" : "en";
}

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const initialLang = await resolveInitialLang();

  return (
    <LanguageProvider initialLang={initialLang} fontClassName={`${onest.variable} ${arabic.variable}`}>
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </LanguageProvider>
  );
}
