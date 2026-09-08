import { NextRequest, NextResponse } from 'next/server';
import { clampPageSize } from '@/lib/list-pagination';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const headers: Record<string, string> = {
  apikey: supabaseAnonKey!,
  Authorization: `Bearer ${supabaseAnonKey}`,
  'Content-Type': 'application/json',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system',
  Prefer: 'return=representation',
};

type RpcRow = {
  customer_id: number;
  patient_id: string;
  customer_name: string;
  gender: string | null;
  age: number | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  dob: string | null;
  total_visits: number;
  last_appointment: string | null;
  last_appointment_time: string | null;
  total_count: string | number;
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get('doctor_id');

    if (!doctorId) {
      return NextResponse.json(
        { success: false, error: 'Doctor ID is required' },
        { status: 400 },
      );
    }

    const qRaw = searchParams.get('q')?.trim() || '';
    const dateFrom = searchParams.get('date_from')?.trim() || null;
    const dateTo = searchParams.get('date_to')?.trim() || null;
    const pageRaw = searchParams.get('page');
    const paginate = pageRaw !== null && pageRaw !== '';
    const pageNum = paginate ? Math.max(1, parseInt(pageRaw || '1', 10) || 1) : 1;
    const pageSize = clampPageSize(searchParams.get('page_size'));

    const pLimit = paginate ? pageSize : 100000;
    const pOffset = paginate ? (pageNum - 1) * pageSize : 0;

    const rpcRes = await fetch(`${supabaseUrl}/rest/v1/rpc/get_doctor_patients_page`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        p_doctor_id: Number(doctorId),
        p_q: qRaw || null,
        p_date_from: dateFrom,
        p_date_to: dateTo,
        p_limit: pLimit,
        p_offset: pOffset,
      }),
    });

    if (!rpcRes.ok) {
      const err = await rpcRes.json().catch(() => ({}));
      console.error('get_doctor_patients_page RPC error:', err);
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch patients',
          details: (err as { message?: string })?.message,
        },
        { status: 500 },
      );
    }

    const rpcRows = (await rpcRes.json()) as RpcRow[];

    const totalFromRow = rpcRows[0]?.total_count;
    const total =
      totalFromRow !== undefined && totalFromRow !== null
        ? typeof totalFromRow === 'string'
          ? parseInt(totalFromRow, 10)
          : totalFromRow
        : 0;

    const data = rpcRows.map((r) => ({
      id: r.customer_id,
      patient_id: r.patient_id,
      customer_name: r.customer_name,
      gender: r.gender,
      age: r.age,
      phone: r.phone,
      email: r.email,
      address: r.address,
      dob: r.dob,
      total_visits: r.total_visits,
      last_appointment: r.last_appointment,
      last_appointment_time: r.last_appointment_time,
    }));

    return NextResponse.json({
      success: true,
      data,
      message:
        data.length === 0 ? 'No patients found for this doctor' : undefined,
      ...(paginate ? { total, page: pageNum, page_size: pageSize } : {}),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error', details: message },
      { status: 500 },
    );
  }
}
