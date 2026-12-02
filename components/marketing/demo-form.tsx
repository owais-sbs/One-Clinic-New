"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/marketing/i18n";
import { brand, demoForm as df } from "@/lib/marketing/content";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s()-]{5,}$/;

type Values = {
  name: string;
  email: string;
  phone: string;
  clinic: string;
  size: string;
  country: string;
  message: string;
  website: string; // honeypot
};

const empty: Values = { name: "", email: "", phone: "", clinic: "", size: "", country: "", message: "", website: "" };

const inputClass =
  "h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 aria-[invalid=true]:border-rose-400";

function Field({
  id,
  label,
  required,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </label>
      {children}
    </div>
  );
}

export function DemoRequestForm() {
  const { t } = useLang();
  const [values, setValues] = useState<Values>(empty);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (error) setError(null);
  };

  const invalid = (key: "name" | "email" | "phone" | "clinic" | "size") =>
    touched &&
    (key === "email"
      ? !EMAIL_RE.test(values.email.trim())
      : key === "phone"
        ? !PHONE_RE.test(values.phone.trim())
        : !values[key].trim());

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);

    if (!values.name.trim() || !values.clinic.trim() || !values.size || !values.email.trim() || !values.phone.trim()) {
      setError(t(df.required));
      return;
    }
    if (!EMAIL_RE.test(values.email.trim())) {
      setError(t(df.invalidEmail));
      return;
    }
    if (!PHONE_RE.test(values.phone.trim())) {
      setError(t(df.invalidPhone));
      return;
    }

    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/demo-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean };
      if (!res.ok || !data.success) throw new Error("failed");
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError(t(df.error));
    }
  }

  if (status === "sent") {
    return (
      <div className="flex flex-col items-center px-4 py-10 text-center" role="status">
        <span className="grid size-14 place-items-center rounded-full bg-[#2CBFAE]/15 text-teal-600">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mk-heading mt-5 text-2xl !text-[#04161b]">{t(df.success.title)}</h2>
        <p className="mt-2 max-w-sm text-[15px] text-slate-600">{t(df.success.desc)}</p>
        <Link
          href="/"
          className="mt-7 inline-flex h-11 items-center justify-center rounded-full bg-[#04161b] px-6 text-sm font-medium text-white transition-colors hover:bg-[#0b2a31]"
        >
          {t(df.success.back)}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="demo-name" label={t(df.fields.name)} required>
          <input
            id="demo-name"
            name="name"
            autoComplete="name"
            value={values.name}
            onChange={set("name")}
            aria-invalid={invalid("name")}
            className={inputClass}
          />
        </Field>
        <Field id="demo-email" label={t(df.fields.email)} required>
          <input
            id="demo-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            dir="ltr"
            value={values.email}
            onChange={set("email")}
            aria-invalid={invalid("email")}
            className={cn(inputClass, "rtl:text-end")}
          />
        </Field>
        <Field id="demo-phone" label={t(df.fields.phone)} required>
          <input
            id="demo-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            value={values.phone}
            onChange={set("phone")}
            aria-invalid={invalid("phone")}
            className={cn(inputClass, "rtl:text-end")}
          />
        </Field>
        <Field id="demo-clinic" label={t(df.fields.clinic)} required>
          <input
            id="demo-clinic"
            name="clinic"
            autoComplete="organization"
            value={values.clinic}
            onChange={set("clinic")}
            aria-invalid={invalid("clinic")}
            className={inputClass}
          />
        </Field>
        <Field id="demo-size" label={t(df.fields.size)} required>
          <select
            id="demo-size"
            name="size"
            value={values.size}
            onChange={set("size")}
            aria-invalid={invalid("size")}
            className={cn(inputClass, !values.size && "text-slate-400")}
          >
            <option value="" disabled>
              {t(df.sizePlaceholder)}
            </option>
            {df.sizeOptions.map((o) => (
              <option key={o.value} value={o.value} className="text-slate-900">
                {t(o.label)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="demo-country" label={t(df.fields.country)}>
          <input
            id="demo-country"
            name="country"
            autoComplete="country-name"
            value={values.country}
            onChange={set("country")}
            className={inputClass}
          />
        </Field>
      </div>

      <Field id="demo-message" label={t(df.fields.message)}>
        <textarea
          id="demo-message"
          name="message"
          rows={4}
          maxLength={1500}
          value={values.message}
          onChange={set("message")}
          className={cn(inputClass, "h-auto resize-y py-3")}
        />
      </Field>

      {/* Honeypot — hidden from people, visible to bots. */}
      <div aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="demo-website">Website</label>
        <input
          id="demo-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={set("website")}
        />
      </div>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-rose-600">
        {error}
        {error === t(df.error) && (
          <>
            {" "}
            <a href={`mailto:${brand.email}`} dir="ltr" className="font-medium underline underline-offset-2">
              {brand.email}
            </a>
          </>
        )}
      </p>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={status === "sending"}
          className="group inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#04161b] px-7 text-sm font-medium text-white shadow-lg shadow-[#04161b]/15 transition-colors hover:bg-[#0b2a31] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/30 disabled:opacity-70"
        >
          {status === "sending" ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {t(df.sending)}
            </>
          ) : (
            <>
              {t(df.submit)}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
