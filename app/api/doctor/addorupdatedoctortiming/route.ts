import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { doctor_id, timings } = body;

    console.log('Received doctor timing data:', body);

    // Validate required fields
    if (!doctor_id || !timings || !Array.isArray(timings)) {
      return NextResponse.json(
        { error: 'Missing required fields: doctor_id and timings array' },
        { status: 400 }
      );
    }

    const currentDateTime = new Date().toISOString();
    const apiUrl = `${supabaseUrl}/rest/v1/doctor_timings`;
    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system'
    };

    // First, delete existing timings for this doctor
    const deleteResponse = await fetch(`${apiUrl}?doctor_id=eq.${doctor_id}`, {
      method: 'DELETE',
      headers,
    });

    if (!deleteResponse.ok && deleteResponse.status !== 404) {
      const error = await deleteResponse.json();
      console.error('Supabase delete error:', error);
      return NextResponse.json(
        { error: 'Failed to delete existing timings', details: error.message },
        { status: 500 }
      );
    }

    // Insert new timings
    const timingsToInsert = timings.map((timing: any) => ({
      doctor_id,
      day_of_week: timing.day_of_week,
      start_time: timing.start_time,
      end_time: timing.end_time,
      break_time: timing.break_time || null,
      slot_duration: timing.slot_duration || 30, // Default 30 minutes
      created_at: currentDateTime,
    }));

    const insertResponse = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(timingsToInsert),
    });

    if (!insertResponse.ok) {
      const error = await insertResponse.json();
      console.error('Supabase insert error:', error);
      return NextResponse.json(
        { 
          error: 'Failed to save doctor timings', 
          details: error.message || error.msg,
          hint: error.hint,
          code: error.code 
        },
        { status: 500 }
      );
    }

    const data = await insertResponse.json();
    return NextResponse.json({
      success: true,
      message: 'Doctor timings saved successfully',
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
