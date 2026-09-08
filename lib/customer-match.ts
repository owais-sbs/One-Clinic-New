/** Digits only — for comparing phone numbers across formats. */
export function normalizePhoneDigits(input: string): string {
  return (input || "").replace(/\D/g, "");
}

/** Last N digits (default 10), for "mostly same" mobile matching. */
export function phoneCoreDigits(input: string, len = 10): string {
  const d = normalizePhoneDigits(input);
  if (d.length <= len) return d;
  return d.slice(-len);
}

/** True if same number allowing different country prefixes / spacing. */
export function phonesMatch(a: string, b: string): boolean {
  const da = normalizePhoneDigits(a);
  const db = normalizePhoneDigits(b);
  if (!da || !db) return false;
  if (da === db) return true;
  const ca = phoneCoreDigits(da);
  const cb = phoneCoreDigits(db);
  if (ca.length >= 8 && cb.length >= 8 && ca === cb) return true;
  return false;
}

export function normalizePersonName(name: string): string {
  return (name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/** Same person name from booking (first + last) vs DB full name. */
export function namesMatch(bookingFullName: string, dbName: string | null | undefined): boolean {
  return normalizePersonName(bookingFullName) === normalizePersonName(dbName || "");
}

export type CustomerRow = {
  id: number;
  name: string | null;
  mobile: string | null;
  email: string | null;
};

type ResolveParams = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  profile: string;
  fullName: string;
  phone: string;
  email: string | null | undefined;
};

const readHeaders = (supabaseAnonKey: string, profile: string) => ({
  apikey: supabaseAnonKey,
  Authorization: `Bearer ${supabaseAnonKey}`,
  "Accept-Profile": profile,
});

/**
 * Find existing customer: prefer same normalized name + matching phone,
 * then same email. Returns null if no match (caller should create).
 */
export async function findExistingCustomerForBooking(
  params: ResolveParams,
): Promise<CustomerRow | null> {
  const { supabaseUrl, supabaseAnonKey, profile, fullName, phone, email } = params;
  const headers = readHeaders(supabaseAnonKey, profile);
  const emailTrim = (email || "").trim();

  const core = phoneCoreDigits(phone);
  if (core.length >= 8) {
    const q = new URLSearchParams();
    q.set("select", "id,name,mobile,email");
    q.set("deleted_at", "is.null");
    q.set("mobile", `ilike.*${core}*`);
    q.set("limit", "80");

    const res = await fetch(`${supabaseUrl}/rest/v1/customers?${q.toString()}`, {
      method: "GET",
      headers,
    });

    if (res.ok) {
      const rows = (await res.json()) as CustomerRow[];
      const matched = rows.filter(
        (r) =>
          r.mobile &&
          phonesMatch(phone, r.mobile) &&
          namesMatch(fullName, r.name),
      );
      if (matched.length > 0) {
        matched.sort((a, b) => a.id - b.id);
        return matched[0];
      }
    }
  }

  if (emailTrim) {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/customers?email=eq.${encodeURIComponent(emailTrim)}&deleted_at=is.null&select=id,name,mobile,email`,
      { method: "GET", headers },
    );
    if (res.ok) {
      const rows = (await res.json()) as CustomerRow[];
      if (rows.length > 0) {
        return rows[0];
      }
    }
  }

  return null;
}

/**
 * Before creating a customer from admin form: match by name + phone when no id.
 */
export async function findExistingCustomerForAdminCreate(
  params: Omit<ResolveParams, "fullName"> & { name: string; mobile: string },
): Promise<CustomerRow | null> {
  return findExistingCustomerForBooking({
    ...params,
    fullName: params.name,
    phone: params.mobile,
    email: params.email,
  });
}
