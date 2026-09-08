import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    const paymentUrl = `${supabaseUrl}/rest/v1/payments?limit=1`;
    
    console.log('Testing connection to:', paymentUrl);
    
    const response = await fetch(paymentUrl, { headers });
    
    const responseText = await response.text();
    console.log('Response status:', response.status);
    console.log('Response:', responseText);

    if (!response.ok) {
      return NextResponse.json({
        success: false,
        message: 'Failed to connect to payments table',
        status: response.status,
        error: responseText,
        url: paymentUrl,
      });
    }

    const data = responseText ? JSON.parse(responseText) : [];

    return NextResponse.json({
      success: true,
      message: 'Successfully connected to payments table',
      recordCount: data.length,
      sampleData: data,
      url: paymentUrl,
    });
  } catch (error: any) {
    console.error('Test connection error:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Internal server error', 
        details: error.message 
      },
      { status: 500 }
    );
  }
}
