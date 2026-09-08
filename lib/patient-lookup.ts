import { CustomerRow, phoneCoreDigits, phonesMatch } from '@/lib/customer-match';

type LookupParams = {
  supabaseUrl: string;
  supabaseKey: string;
  profile?: string;
};

export type PatientLookupRow = CustomerRow & {
  age?: number | null;
  gender?: string | null;
  address?: string | null;
};

const patientSelect = 'id,name,mobile,email,age,gender,address';

const readHeaders = (supabaseKey: string, profile: string) => ({
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  'Accept-Profile': profile,
});

export async function findPatientByPhone(
  params: LookupParams & { phone: string },
): Promise<PatientLookupRow | null> {
  const profile = params.profile || 'doctor_booking_system';
  const core = phoneCoreDigits(params.phone);
  if (core.length < 8) return null;

  const query = new URLSearchParams();
  query.set('select', patientSelect);
  query.set('deleted_at', 'is.null');
  query.set('mobile', `ilike.*${core}*`);
  query.set('limit', '80');

  const response = await fetch(`${params.supabaseUrl}/rest/v1/customers?${query.toString()}`, {
    method: 'GET',
    headers: readHeaders(params.supabaseKey, profile),
  });

  if (!response.ok) return null;

  const rows = (await response.json()) as PatientLookupRow[];
  const matched = rows.filter((row) => row.mobile && phonesMatch(params.phone, row.mobile));
  if (matched.length === 0) return null;

  matched.sort((a, b) => a.id - b.id);
  return matched[0];
}

export async function findPatientByEmail(
  params: LookupParams & { email: string },
): Promise<PatientLookupRow | null> {
  const profile = params.profile || 'doctor_booking_system';
  const email = params.email.trim();
  if (!email) return null;

  const response = await fetch(
    `${params.supabaseUrl}/rest/v1/customers?email=ilike.${encodeURIComponent(email)}&deleted_at=is.null&select=${patientSelect}&limit=1`,
    { method: 'GET', headers: readHeaders(params.supabaseKey, profile) },
  );

  if (!response.ok) return null;

  const rows = (await response.json()) as PatientLookupRow[];
  return rows[0] || null;
}

export async function findDuplicatePatientByPriority(
  params: LookupParams & { phone?: string | null; email?: string | null },
): Promise<{ matchType: 'phone' | 'email'; patient: PatientLookupRow } | null> {
  if (params.phone) {
    const byPhone = await findPatientByPhone({ ...params, phone: params.phone });
    if (byPhone) return { matchType: 'phone', patient: byPhone };
  }

  if (params.email?.trim()) {
    const byEmail = await findPatientByEmail({ ...params, email: params.email.trim() });
    if (byEmail) return { matchType: 'email', patient: byEmail };
  }

  return null;
}
