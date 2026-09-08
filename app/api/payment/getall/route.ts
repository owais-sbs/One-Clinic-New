import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const booking_id = searchParams.get('booking_id');
    const payment_status = searchParams.get('payment_status');

    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    let url = `${supabaseUrl}/rest/v1/payments?select=*,bookings(booking_reference,customers(name,email),doctors(doctor_name),services(service_name))&order=created_at.desc`;

    if (booking_id) {
      url += `&booking_id=eq.${booking_id}`;
    }
    if (payment_status) {
      url += `&payment_status=eq.${payment_status}`;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      const error = await response.json();
      console.error('Failed to fetch payments:', error);
      return NextResponse.json(
        { error: 'Failed to fetch payments', details: error },
        { status: 500 }
      );
    }

    const payments = await response.json();

    return NextResponse.json({
      success: true,
      data: payments,
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
