import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { booking_id, amount, currency, payment_status, transaction_reference } = body;

    console.log('Received payment save request:', body);

    // Validate required fields
    if (!booking_id || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields: booking_id and amount are required' },
        { status: 400 }
      );
    }

    const currentDateTime = new Date().toISOString();
    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system'
    };

    const paymentUrl = `${supabaseUrl}/rest/v1/payments`;
    const paymentPayload = {
      booking_id: parseInt(booking_id),
      amount: parseFloat(amount),
      currency: currency || 'INR',
      payment_status: payment_status || 'Paid',
      payment_gateway: 'Stripe',
      transaction_reference: transaction_reference || null,
      payment_date: currentDateTime,
      created_at: currentDateTime,
    };

    console.log('Attempting to save payment with payload:', paymentPayload);

    const paymentResponse = await fetch(paymentUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(paymentPayload),
    });

    const responseText = await paymentResponse.text();
    console.log('Response status:', paymentResponse.status);
    console.log('Response text:', responseText);

    if (!paymentResponse.ok) {
      let errorDetails;
      try {
        errorDetails = JSON.parse(responseText);
      } catch {
        errorDetails = responseText;
      }
      
      console.error('Failed to save payment record:', errorDetails);
      return NextResponse.json(
        { 
          error: 'Failed to save payment record', 
          details: errorDetails,
          status: paymentResponse.status 
        },
        { status: paymentResponse.status }
      );
    }

    const paymentData = responseText ? JSON.parse(responseText) : null;
    console.log('Payment saved successfully:', paymentData);

    return NextResponse.json({
      success: true,
      message: 'Payment record saved successfully',
      data: paymentData,
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
