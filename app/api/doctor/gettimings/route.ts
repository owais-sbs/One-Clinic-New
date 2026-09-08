import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const doctor_id = searchParams.get('doctor_id');

    if (!doctor_id) {
      return NextResponse.json(
        { error: 'Missing required parameter: doctor_id' },
        { status: 400 }
      );
    }

    const apiUrl = `${supabaseUrl}/rest/v1/doctor_timings?doctor_id=eq.${doctor_id}&order=day_of_week.asc,start_time.asc`;
    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Supabase fetch error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch doctor timings', details: error.message },
        { status: 500 }
      );
    }

    const data = await response.json();
    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
