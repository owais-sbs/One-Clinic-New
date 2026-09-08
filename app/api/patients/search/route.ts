import { NextRequest, NextResponse } from 'next/server';
import { findPatientByEmail, findPatientByPhone } from '@/lib/patient-lookup';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ success: false, error: 'Supabase configuration missing' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const phone = searchParams.get('phone')?.trim() || '';
    const email = searchParams.get('email')?.trim() || '';

    if (!phone && !email) {
      return NextResponse.json({ success: false, error: 'Phone or email is required' }, { status: 400 });
    }

    const patient = phone
      ? await findPatientByPhone({ supabaseUrl, supabaseKey: supabaseAnonKey, phone })
      : await findPatientByEmail({ supabaseUrl, supabaseKey: supabaseAnonKey, email });

    return NextResponse.json({
      success: true,
      data: patient,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: 'Internal server error', details: message }, { status: 500 });
  }
}
