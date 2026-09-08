const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export type WhatsAppConfigRow = {
  id?: number;
  base_url: string | null;
  api_key: string | null;
  session_name: string | null;
  owner_phone: string | null;
  admin_phone: string | null;
  is_enabled: boolean | null;
};

function restHeaders(content = false): Record<string, string> {
  return {
    apikey: supabaseAnonKey || "",
    Authorization: `Bearer ${supabaseAnonKey}`,
    "Accept-Profile": "doctor_booking_system",
    ...(content
      ? {
          "Content-Type": "application/json",
          "Content-Profile": "doctor_booking_system",
          Prefer: "return=representation",
        }
      : {}),
  };
}

/** Full row from DB — server-only; never send to the browser. */
export async function fetchWhatsAppConfigRow(): Promise<WhatsAppConfigRow | null> {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  const res = await fetch(
    `${supabaseUrl}/rest/v1/whatsapp_config?select=*&order=id.desc&limit=1`,
    {
      method: "GET",
      headers: restHeaders(false),
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as WhatsAppConfigRow[];
  return rows?.[0] ?? null;
}

/** Safe fields for SSR / JSON responses (no URL, no API key). */
export function sanitizeWhatsAppConfigForClient(row: WhatsAppConfigRow | null): {
  configured: boolean;
  owner_phone: string;
  admin_phone: string;
  session_name: string;
  is_enabled: boolean;
} {
  if (!row) {
    return {
      configured: false,
      owner_phone: "",
      admin_phone: "",
      session_name: "default",
      is_enabled: true,
    };
  }
  const hasUrl = !!(process.env.WAHA_BASE_URL?.trim() || String(row.base_url || "").trim());
  const hasKey = !!(process.env.WAHA_API_KEY?.trim() || String(row.api_key || "").trim());
  return {
    configured: hasUrl && hasKey,
    owner_phone: row.owner_phone || "",
    admin_phone: row.admin_phone || "",
    session_name: row.session_name || "default",
    is_enabled: row.is_enabled !== false,
  };
}

/**
 * Resolved credentials for server-side WhatsApp gateway calls (env overrides DB).
 */
export async function getResolvedWhatsAppCredentials(): Promise<{
  base_url: string;
  api_key: string;
  session_name: string;
  owner_phone: string | null;
} | null> {
  const row = await fetchWhatsAppConfigRow();
  const base_url =
    process.env.WAHA_BASE_URL?.trim() || String(row?.base_url || "").trim() || "";
  const api_key =
    process.env.WAHA_API_KEY?.trim() || String(row?.api_key || "").trim() || "";
  if (!base_url || !api_key) return null;
  return {
    base_url,
    api_key,
    session_name: row?.session_name?.trim() || "default",
    owner_phone: row?.owner_phone ?? null,
  };
}
