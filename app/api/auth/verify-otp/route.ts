import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const dbHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  'Content-Type': 'application/json',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system',
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = body.email?.trim().toLowerCase();
    const otp = body.otp?.trim();

    console.log('[verify-otp] email:', email, '| otp:', otp);

    if (!email || !otp) {
      return NextResponse.json({ success: false, error: 'Email and OTP are required' }, { status: 400 });
    }

    const res = await fetch(
      `${supabaseUrl}/rest/v1/accounts?email=ilike.${encodeURIComponent(email)}&select=id,email,reset_otp,otp_expiry`,
      { headers: dbHeaders }
    );

    const raw = await res.text();
    console.log('[verify-otp] DB response:', raw);

    let accounts: any[];
    try {
      accounts = JSON.parse(raw);
    } catch {
      return NextResponse.json({ success: false, error: 'DB parse error: ' + raw }, { status: 500 });
    }

    if (!Array.isArray(accounts) || accounts.length === 0) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const user = accounts[0];
    console.log('[verify-otp] user id:', user.id, '| stored OTP:', user.reset_otp, '| expiry:', user.otp_expiry);

    if (!('reset_otp' in user)) {
      return NextResponse.json(
        { success: false, error: 'DB columns missing — run migration to add reset_otp and otp_expiry' },
        { status: 500 }
      );
    }

    if (!user.reset_otp) {
      return NextResponse.json({ success: false, error: 'No OTP found — please request a new one' }, { status: 400 });
    }

    if (user.reset_otp !== otp) {
      return NextResponse.json({ success: false, error: 'Invalid OTP' }, { status: 400 });
    }

    // Supabase stores TIMESTAMP WITHOUT TIME ZONE — no trailing Z.
    // Appending Z forces UTC parsing so local-timezone offsets don't
    // make a fresh OTP look expired.
    const expiryStr = user.otp_expiry.endsWith('Z') ? user.otp_expiry : user.otp_expiry + 'Z';
    const expiryDate = new Date(expiryStr);
    const now = new Date();
    console.log('[verify-otp] expiry (UTC):', expiryDate.toISOString(), '| now (UTC):', now.toISOString());

    if (expiryDate < now) {
      return NextResponse.json({ success: false, error: 'OTP has expired — please request a new one' }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'OTP verified' });
  } catch (err) {
    console.error('[verify-otp] error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
