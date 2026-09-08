import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const headers = {
  'apikey': supabaseAnonKey,
  'Authorization': `Bearer ${supabaseAnonKey}`,
  'Content-Type': 'application/json',
  'Prefer': 'return=representation',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system'
};

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { account_id, status } = body;

    if (!account_id || status === undefined) {
      return NextResponse.json(
        { success: false, error: 'account_id and status are required' },
        { status: 400 }
      );
    }

    const currentDateTime = new Date().toISOString();

    const response = await fetch(
      `${supabaseUrl}/rest/v1/accounts?id=eq.${account_id}`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          status,
          updated_at: currentDateTime,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Account update error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to update account status' },
        { status: 500 }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      success: true,
      message: 'Account status updated successfully',
      data: data[0],
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
