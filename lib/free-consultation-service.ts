const FREE_CONSULTATION_SERVICE_NAME = "Free Consultation";
const FREE_CONSULTATION_DESCRIPTION =
  "Complimentary consultation with an available doctor.";

type ServiceRow = {
  id: number;
  service_name: string;
  description?: string | null;
  price?: number | null;
  usd_price?: number | null;
  status?: boolean;
};

const normalizeServiceName = (value: string) =>
  (value || "").trim().toLowerCase().replace(/\s+/g, " ");

export const isFreeConsultationServiceName = (value: string) =>
  normalizeServiceName(value) === normalizeServiceName(FREE_CONSULTATION_SERVICE_NAME);

export async function ensureFreeConsultationService(options: {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}) {
  const supabaseUrl = options.supabaseUrl;
  const supabaseAnonKey = options.supabaseAnonKey;

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  const headers = {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
    "Content-Type": "application/json",
    "Accept-Profile": "doctor_booking_system",
    "Content-Profile": "doctor_booking_system",
    Prefer: "return=representation",
  };

  const listUrl = `${supabaseUrl}/rest/v1/services?select=id,service_name,description,price,usd_price,status&order=created_at.desc`;
  const listResponse = await fetch(listUrl, { method: "GET", headers });
  if (!listResponse.ok) {
    return null;
  }

  const rows: ServiceRow[] = await listResponse.json();
  const existing = rows.find((row) => isFreeConsultationServiceName(row.service_name));

  if (!existing) {
    const now = new Date().toISOString();
    const createResponse = await fetch(`${supabaseUrl}/rest/v1/services`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        service_name: FREE_CONSULTATION_SERVICE_NAME,
        description: FREE_CONSULTATION_DESCRIPTION,
        price: 0,
        usd_price: 0,
        status: true,
        created_at: now,
        updated_at: now,
      }),
    });
    if (!createResponse.ok) {
      return null;
    }
    const created = await createResponse.json();
    return created?.[0] || null;
  }

  const needsPatch =
    existing.status !== true ||
    Number(existing.price || 0) !== 0 ||
    Number(existing.usd_price || 0) !== 0;

  if (!needsPatch) {
    return existing;
  }

  const patchResponse = await fetch(`${supabaseUrl}/rest/v1/services?id=eq.${existing.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      status: true,
      price: 0,
      usd_price: 0,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!patchResponse.ok) {
    return existing;
  }
  const patched = await patchResponse.json();
  return patched?.[0] || existing;
}

export { FREE_CONSULTATION_SERVICE_NAME };
