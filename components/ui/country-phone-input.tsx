"use client";

import PhoneInput, { Country, parsePhoneNumber } from "react-phone-number-input";

type CountryPhoneInputProps = {
  countryDial: string;
  phoneNumber: string;
  onCountryDialChange: (dial: string) => void;
  onPhoneNumberChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

export function CountryPhoneInput({
  countryDial,
  phoneNumber,
  onCountryDialChange,
  onPhoneNumberChange,
  placeholder = "Phone number",
  disabled = false,
  className = "",
}: CountryPhoneInputProps) {
  const composedValue =
    phoneNumber && phoneNumber.trim().length > 0
      ? `${countryDial}${phoneNumber}`
      : undefined;

  const defaultCountry: Country = countryDial === "+91" ? "IN" : "US";

  const handleChange = (value?: string) => {
    if (!value) {
      onCountryDialChange("+91");
      onPhoneNumberChange("");
      return;
    }

    const parsed = parsePhoneNumber(value);
    if (!parsed) {
      const raw = value.replace(/[^\d+]/g, "");
      onCountryDialChange(raw.startsWith("+") ? raw : "+91");
      onPhoneNumberChange("");
      return;
    }

    onCountryDialChange(`+${parsed.countryCallingCode}`);
    onPhoneNumberChange(parsed.nationalNumber || "");
  };

  return (
    <div className={className}>
      <PhoneInput
        international
        defaultCountry={defaultCountry}
        countries={undefined}
        value={composedValue}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        className="PhoneInput rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-within:ring-1 focus-within:ring-ring"
      />
    </div>
  );
}
