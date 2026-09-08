import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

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
    const newPassword = body.newPassword;

    console.log('[reset-password] email:', email, '| otp:', otp);

    if (!email || !otp || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Email, OTP, and new password are required' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Case-insensitive lookup
    const res = await fetch(
      `${supabaseUrl}/rest/v1/accounts?email=ilike.${encodeURIComponent(email)}&select=id,reset_otp,otp_expiry`,
      { headers: dbHeaders }
    );

    const accounts = await res.json();
    console.log('[reset-password] DB response:', JSON.stringify(accounts));

    if (!Array.isArray(accounts) || !accounts.length) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const user = accounts[0];

    if (!user.reset_otp || user.reset_otp !== otp) {
      return NextResponse.json({ success: false, error: 'Invalid OTP' }, { status: 400 });
    }

    const expiryStr = user.otp_expiry.endsWith('Z') ? user.otp_expiry : user.otp_expiry + 'Z';
    if (!user.otp_expiry || new Date(expiryStr) < new Date()) {
      return NextResponse.json({ success: false, error: 'OTP has expired' }, { status: 400 });
    }

    const password_hash = await bcrypt.hash(newPassword, 10);

    // Update password and clear OTP fields
    await fetch(`${supabaseUrl}/rest/v1/accounts?id=eq.${user.id}`, {
      method: 'PATCH',
      headers: dbHeaders,
      body: JSON.stringify({ password_hash, reset_otp: null, otp_expiry: null }),
    });

    console.log('[reset-password] Password updated for id:', user.id);

    return NextResponse.json({ success: true, message: 'Password reset successful' });
  } catch (err) {
    console.error('[reset-password] Unexpected error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
