import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    const url = `${supabaseUrl}/rest/v1/payments?id=eq.${id}&select=*,bookings(booking_reference,appointment_date,appointment_time,customers(name,email,mobile),doctors(doctor_name),services(service_name,price))`;
    const response = await fetch(url, { headers });

    if (!response.ok) {
      const error = await response.json();
      console.error('Failed to fetch payment:', error);
      return NextResponse.json(
        { error: 'Failed to fetch payment', details: error },
        { status: 500 }
      );
    }

    const payments = await response.json();

    if (payments.length === 0) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: payments[0],
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
