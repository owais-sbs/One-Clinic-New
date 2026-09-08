import { NextRequest, NextResponse } from 'next/server';
import { findDuplicatePatientByPriority } from '@/lib/patient-lookup';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ success: false, error: 'Supabase configuration missing' }, { status: 500 });
    }

    const body = await request.json();
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!phone && !email) {
      return NextResponse.json({ success: false, error: 'Phone or email is required' }, { status: 400 });
    }

    const duplicate = await findDuplicatePatientByPriority({
      supabaseUrl,
      supabaseKey: supabaseAnonKey,
      phone,
      email,
    });

    return NextResponse.json({
      success: true,
      exists: Boolean(duplicate),
      match_type: duplicate?.matchType || null,
      data: duplicate?.patient || null,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: 'Internal server error', details: message }, { status: 500 });
  }
}
