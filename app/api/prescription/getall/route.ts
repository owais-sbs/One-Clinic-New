import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const doctor_id = searchParams.get('doctor_id');
    const customer_id = searchParams.get('customer_id');
    const booking_id = searchParams.get('booking_id');

    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    let url = `${supabaseUrl}/rest/v1/prescriptions?select=*,bookings(*,customers(*),doctors(*))&order=created_at.desc`;

    if (doctor_id) {
      url += `&doctor_id=eq.${doctor_id}`;
    }
    if (customer_id) {
      url += `&customer_id=eq.${customer_id}`;
    }
    if (booking_id) {
      url += `&booking_id=eq.${booking_id}`;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      const error = await response.json();
      console.error('Failed to fetch prescriptions:', error);
      return NextResponse.json(
        { error: 'Failed to fetch prescriptions', details: error },
        { status: 500 }
      );
    }

    const prescriptions = await response.json();

    return NextResponse.json({
      success: true,
      data: prescriptions,
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
