"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { getCountries, getCountryCallingCode, type CountryCode as Country } from "libphonenumber-js/min";
import { cn } from "@/lib/utils";

type CountryOption = {
  code: Country;
  name: string;
  englishName: string;
  dialCode: string;
};

type CountryComboboxProps = {
  id: string;
  value: Country | "";
  onChange: (country: Country) => void;
  language: "en" | "ar";
  variant?: "country" | "dial";
  placeholder: string;
  noResultsLabel: string;
  invalid?: boolean;
  className?: string;
};

function getDialCode(country: Country) {
  try {
    return `+${getCountryCallingCode(country)}`;
  } catch {
    return "";
  }
}

export function CountryCombobox({
  id,
  value,
  onChange,
  language,
  variant = "country",
  placeholder,
  noResultsLabel,
  invalid = false,
  className,
}: CountryComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const options = useMemo<CountryOption[]>(() => {
    const localizedNames = new Intl.DisplayNames([language], { type: "region" });
    const englishNames = new Intl.DisplayNames(["en"], { type: "region" });

    return getCountries()
      .map((code) => ({
        code,
        name: localizedNames.of(code) || code,
        englishName: englishNames.of(code) || code,
        dialCode: getDialCode(code),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, language));
  }, [language]);

  const selected = options.find((option) => option.code === value);
  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    if (!search) return options;
    return options.filter((option) =>
      [option.name, option.englishName, option.code, option.dialCode, option.dialCode.replace("+", "")]
        .join(" ")
        .toLocaleLowerCase()
        .includes(search),
    );
  }, [options, query]);

  const displayValue = selected
    ? variant === "dial"
      ? `${selected.code} ${selected.dialCode}`
      : selected.name
    : "";

  useEffect(() => {
    if (!open || !filtered[activeIndex]) return;
    document.getElementById(`${listId}-${filtered[activeIndex].code}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, filtered, listId, open]);

  function selectCountry(option: CountryOption) {
    onChange(option.code);
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  }

  function openList() {
    const selectedIndex = Math.max(0, filtered.findIndex((option) => option.code === value));
    setActiveIndex(selectedIndex);
    setQuery("");
    setOpen(true);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      if (!filtered.length) return;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => (index + direction + filtered.length) % filtered.length);
      return;
    }
    if (event.key === "Enter" && open && filtered[activeIndex]) {
      event.preventDefault();
      selectCountry(filtered[activeIndex]);
    }
  }

  return (
    <div
      className={cn("relative", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
          setQuery("");
        }
      }}
    >
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && filtered[activeIndex] ? `${listId}-${filtered[activeIndex].code}` : undefined}
        aria-invalid={invalid}
        autoComplete="off"
        dir={variant === "dial" ? "ltr" : undefined}
        value={open ? query : displayValue}
        placeholder={placeholder}
        onFocus={openList}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={cn(
          "h-12 w-full rounded-xl border border-slate-200 bg-white pe-10 ps-4 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 aria-[invalid=true]:border-rose-400",
          variant === "dial" && "px-3 pe-8 text-sm",
        )}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            inputRef.current?.focus();
            openList();
          }
        }}
        className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400"
      >
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className={cn(
          "absolute start-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10",
          variant === "dial" ? "w-72" : "w-full min-w-64",
        )}>
          {filtered.length ? (
            <ul id={listId} role="listbox" aria-label={placeholder} className="max-h-64 overflow-y-auto p-1.5">
              {filtered.map((option, index) => (
                <li
                  id={`${listId}-${option.code}`}
                  key={option.code}
                  role="option"
                  aria-selected={option.code === value}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectCountry(option)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700",
                    index === activeIndex && "bg-emerald-50 text-emerald-950",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{option.name}</span>
                  <span dir="ltr" className="shrink-0 text-xs font-medium text-slate-500">{option.dialCode}</span>
                  {option.code === value && <Check className="size-4 shrink-0 text-emerald-700" aria-hidden="true" />}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-5 text-center text-sm text-slate-500">{noResultsLabel}</p>
          )}
        </div>
      )}
    </div>
  );
}
