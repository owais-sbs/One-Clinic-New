"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { getCountryCallingCode, isPossiblePhoneNumber, parsePhoneNumber, type CountryCode as Country } from "libphonenumber-js/min";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/marketing/i18n";
import { brand, demoForm as df } from "@/lib/marketing/content";
import { CountryCombobox } from "./country-combobox";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Values = {
  name: string;
  email: string;
  phone: string;
  phoneCountry: Country;
  clinic: string;
  size: string;
  country: Country | "";
  branches: string;
  software: string;
  requirements: string[];
  message: string;
  website: string; // honeypot
};

const initialValues: Values = {
  name: "",
  email: "",
  phone: "",
  phoneCountry: "IN",
  clinic: "",
  size: "",
  country: "IN",
  branches: "",
  software: "",
  requirements: [],
  message: "",
  website: "",
};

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
  const { t, lang } = useLang();
  const [values, setValues] = useState<Values>(initialValues);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "sent-unconfirmed">("idle");
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const emailParam = new URLSearchParams(window.location.search).get("email")?.trim();
    if (emailParam) {
      setValues((current) => (current.email ? current : { ...current, email: emailParam }));
    }
  }, []);

  const set = (key: Exclude<keyof Values, "requirements">) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }));
    if (error) setError(null);
  };

  function fullPhoneNumber() {
    const nationalNumber = values.phone.trim();
    if (!nationalNumber) return "";
    const parsed = parsePhoneNumber(nationalNumber, values.phoneCountry);
    if (parsed) return parsed.number;
    if (nationalNumber.startsWith("+")) return nationalNumber.replace(/[^\d+]/g, "");
    return `+${getCountryCallingCode(values.phoneCountry)}${nationalNumber.replace(/\D/g, "")}`;
  }

  function validPhoneNumber() {
    const phone = fullPhoneNumber();
    return Boolean(phone && isPossiblePhoneNumber(phone));
  }

  const invalid = (key: "name" | "email" | "phone" | "clinic" | "size" | "country" | "branches") =>
    touched &&
    (key === "email"
      ? !EMAIL_RE.test(values.email.trim())
      : key === "phone"
        ? !validPhoneNumber()
        : !values[key].trim());

  function selectCountry(country: Country) {
    setValues((current) => ({ ...current, country, phoneCountry: country }));
    if (error) setError(null);
  }

  function toggleRequirement(requirement: string) {
    setValues((current) => ({
      ...current,
      requirements: current.requirements.includes(requirement)
        ? current.requirements.filter((item) => item !== requirement)
        : [...current.requirements, requirement],
    }));
    if (error) setError(null);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setTouched(true);

    if (
      !values.name.trim() ||
      !values.clinic.trim() ||
      !values.size ||
      !values.country ||
      !values.branches ||
      !values.email.trim() ||
      !values.phone.trim()
    ) {
      setError(t(df.required));
      return;
    }
    if (!EMAIL_RE.test(values.email.trim())) {
      setError(t(df.invalidEmail));
      return;
    }
    if (!validPhoneNumber()) {
      setError(t(df.invalidPhone));
      return;
    }

    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/demo-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, phone: fullPhoneNumber(), language: lang }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; confirmationSent?: boolean };
      if (res.status === 429) {
        setStatus("idle");
        setError(t(df.tooMany));
        return;
      }
      if (!res.ok || !data.success) throw new Error("failed");
      setStatus(data.confirmationSent === false ? "sent-unconfirmed" : "sent");
    } catch {
      setStatus("idle");
      setError(t(df.error));
    }
  }

  if (status === "sent" || status === "sent-unconfirmed") {
    return (
      <div className="flex flex-col items-center px-4 py-10 text-center" role="status">
        <span className="grid size-14 place-items-center rounded-full bg-teal-50 text-teal-600 ring-1 ring-inset ring-teal-100">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mk-heading mt-5 text-2xl text-slate-900">{t(df.success.title)}</h2>
        <p className="mt-2 max-w-sm text-[15px] text-slate-600">{t(df.success.desc)}</p>
        {status === "sent" ? (
          <p className="mt-4 text-sm font-medium text-teal-700">{t(df.success.emailNote)}</p>
        ) : (
          <p className="mt-4 max-w-md text-sm leading-6 text-amber-800">
            {t(df.success.emailIssue)}{" "}
            <a href={`mailto:${brand.email}`} dir="ltr" className="font-semibold underline underline-offset-2">
              {brand.email}
            </a>
          </p>
        )}
        <Link
          href="/"
          className="mt-7 inline-flex h-11 items-center justify-center rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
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
            maxLength={120}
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
            maxLength={200}
            dir="ltr"
            value={values.email}
            onChange={set("email")}
            aria-invalid={invalid("email")}
            className={cn(inputClass, "rtl:text-end")}
          />
        </Field>
        <Field id="demo-phone" label={t(df.fields.phone)} required>
          <div dir="ltr" className="grid grid-cols-[116px_minmax(0,1fr)] gap-2">
            <CountryCombobox
              id="demo-phone-country"
              variant="dial"
              value={values.phoneCountry}
              onChange={selectCountry}
              language={lang}
              placeholder={t(df.dialPlaceholder)}
              noResultsLabel={t(df.noCountryResults)}
              invalid={invalid("phone")}
            />
            <input
              id="demo-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder={t(df.phonePlaceholder)}
              maxLength={24}
              dir="ltr"
              value={values.phone}
              onChange={set("phone")}
              aria-invalid={invalid("phone")}
              className={inputClass}
            />
          </div>
        </Field>
        <Field id="demo-clinic" label={t(df.fields.clinic)} required>
          <input
            id="demo-clinic"
            name="clinic"
            autoComplete="organization"
            maxLength={160}
            value={values.clinic}
            onChange={set("clinic")}
            aria-invalid={invalid("clinic")}
            className={inputClass}
          />
        </Field>
        <Field id="demo-country" label={t(df.fields.country)} required>
          <CountryCombobox
            id="demo-country"
            value={values.country}
            onChange={selectCountry}
            language={lang}
            placeholder={t(df.countryPlaceholder)}
            noResultsLabel={t(df.noCountryResults)}
            invalid={invalid("country")}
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
            <option value="" disabled>{t(df.sizePlaceholder)}</option>
            {df.sizeOptions.map((option) => (
              <option key={option.value} value={option.value} className="text-slate-900">
                {t(option.label)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="demo-branches" label={t(df.fields.branches)} required>
          <select
            id="demo-branches"
            name="branches"
            value={values.branches}
            onChange={set("branches")}
            aria-invalid={invalid("branches")}
            className={cn(inputClass, !values.branches && "text-slate-400")}
          >
            <option value="" disabled>{t(df.branchPlaceholder)}</option>
            {df.branchOptions.map((option) => (
              <option key={option.value} value={option.value} className="text-slate-900">
                {t(option.label)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="demo-software" label={t(df.fields.software)}>
          <input
            id="demo-software"
            name="software"
            maxLength={160}
            placeholder={t(df.softwarePlaceholder)}
            value={values.software}
            onChange={set("software")}
            className={inputClass}
          />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2.5 block text-sm font-medium text-slate-700">{t(df.fields.requirements)}</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {df.requirementOptions.map((option) => {
            const checked = values.requirements.includes(option.value);
            return (
              <label
                key={option.value}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                  checked
                    ? "border-teal-300 bg-teal-50 font-medium text-teal-950"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                )}
              >
                <input
                  type="checkbox"
                  name="requirements"
                  value={option.value}
                  checked={checked}
                  onChange={() => toggleRequirement(option.value)}
                  className="size-4 shrink-0 accent-teal-700"
                />
                {t(option.label)}
              </label>
            );
          })}
        </div>
      </fieldset>

      <Field id="demo-message" label={t(df.fields.message)}>
        <textarea
          id="demo-message"
          name="message"
          rows={3}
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
          className="group inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-7 text-sm font-semibold text-white shadow-sm shadow-teal-700/20 transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/30 disabled:opacity-70 sm:w-auto"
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
