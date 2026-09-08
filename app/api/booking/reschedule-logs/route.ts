import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const booking_id = searchParams.get('booking_id');

    if (!booking_id) {
      return NextResponse.json(
        { error: 'Missing required parameter: booking_id' },
        { status: 400 }
      );
    }

    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    // Fetch reschedule logs for this booking
    const logsUrl = `${supabaseUrl}/rest/v1/booking_reschedule_logs?booking_id=eq.${booking_id}&order=created_at.desc`;
    const logsResponse = await fetch(logsUrl, { headers });

    if (!logsResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch reschedule logs' }, { status: 500 });
    }

    const logs = await logsResponse.json();

    return NextResponse.json({
      success: true,
      data: logs,
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
