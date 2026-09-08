import { NextRequest, NextResponse } from 'next/server';
import { ilikePattern } from '@/lib/list-pagination';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const LIMIT = 5;

export async function GET(request: NextRequest) {
  const q = new URL(request.url).searchParams.get('q')?.trim() || '';
  if (q.length < 2) return NextResponse.json({ results: [] });

  const pattern = ilikePattern(q);
  const headers = {
    apikey: supabaseAnonKey!,
    Authorization: `Bearer ${supabaseAnonKey}`,
    'Accept-Profile': 'doctor_booking_system',
  };

  const custParams = new URLSearchParams({
    select: 'id,name,email,mobile',
    deleted_at: 'is.null',
    or: `(name.ilike.${pattern},email.ilike.${pattern},mobile.ilike.${pattern})`,
    limit: String(LIMIT),
  });

  const docParams = new URLSearchParams({
    select: 'id,doctor_name,specialization,email',
    deleted_at: 'is.null',
    or: `(doctor_name.ilike.${pattern},email.ilike.${pattern},specialization.ilike.${pattern})`,
    limit: String(LIMIT),
  });

  const bookParams = new URLSearchParams({
    select: 'id,booking_reference,appointment_date,booking_status,customers(name),doctors(doctor_name)',
    or: `(booking_reference.ilike.${pattern})`,
    limit: String(LIMIT),
  });

  try {
    const [custRes, docRes, bookRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/customers?${custParams}`, { headers }),
      fetch(`${supabaseUrl}/rest/v1/doctors?${docParams}`, { headers }),
      fetch(`${supabaseUrl}/rest/v1/bookings?${bookParams}`, { headers }),
    ]);

    const [customers, doctors, bookings] = await Promise.all([
      custRes.ok ? custRes.json() : [],
      docRes.ok ? docRes.json() : [],
      bookRes.ok ? bookRes.json() : [],
    ]);

    const results = [
      ...(customers as any[]).map((c) => ({
        id: `customer-${c.id}`,
        name: c.name || c.email || `Customer #${c.id}`,
        subtitle: c.email || c.mobile || '',
        type: 'Patient',
        url: `/admin/customers/${c.id}`,
      })),
      ...(doctors as any[]).map((d) => ({
        id: `doctor-${d.id}`,
        name: d.doctor_name || d.email || `Doctor #${d.id}`,
        subtitle: d.specialization || d.email || '',
        type: 'Doctor',
        url: `/admin/doctors/${d.id}`,
      })),
      ...(bookings as any[]).map((b) => ({
        id: `booking-${b.id}`,
        name: b.booking_reference || `BK${String(b.id).padStart(6, '0')}`,
        subtitle: `${b.customers?.name || ''} · ${b.appointment_date || ''}`,
        type: 'Booking',
        url: `/admin/bookings?from=&to=`,
      })),
    ];

    return NextResponse.json({ results });
  } catch (err) {
    console.error('Search API error:', err);
    return NextResponse.json({ results: [] });
  }
}
