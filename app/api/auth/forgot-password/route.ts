import { NextRequest, NextResponse } from 'next/server';
import { sendEmail } from '@/lib/email';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const dbHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  'Content-Type': 'application/json',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system',
};

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = body.email?.trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ success: false, error: 'Email is required' }, { status: 400 });
    }

    console.log('[forgot-password] Looking up email:', email);

    // Case-insensitive lookup using ilike
    const res = await fetch(
      `${supabaseUrl}/rest/v1/accounts?email=ilike.${encodeURIComponent(email)}&select=id,email`,
      { headers: dbHeaders }
    );

    const accounts = await res.json();
    console.log('[forgot-password] DB response:', JSON.stringify(accounts));

    if (!Array.isArray(accounts) || !accounts.length) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const user = accounts[0];
    const otp = generateOtp();
    const expiry = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

    // Save OTP + expiry
    const patchRes = await fetch(`${supabaseUrl}/rest/v1/accounts?id=eq.${user.id}`, {
      method: 'PATCH',
      headers: { ...dbHeaders, 'Prefer': 'return=representation' },
      body: JSON.stringify({ reset_otp: otp, otp_expiry: expiry }),
    });
    const patchBody = await patchRes.text();
    console.log('[forgot-password] OTP save status:', patchRes.status, '| body:', patchBody);

    // Send email
    const result = await sendEmail({
      to: user.email, // use the stored email (correct casing)
      subject: 'Password Reset OTP - OneClinic',
      text: `Your OTP for password reset is: ${otp}\n\nThis OTP is valid for 10 minutes.`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e2e8f0;border-radius:12px">
          <h2 style="color:#059669;margin-bottom:8px">Password Reset</h2>
          <p style="color:#475569">Use the OTP below to reset your password. It expires in <strong>10 minutes</strong>.</p>
          <div style="font-size:36px;font-weight:700;letter-spacing:8px;color:#0f172a;text-align:center;padding:24px 0">${otp}</div>
          <p style="color:#94a3b8;font-size:13px">If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    if (!result.ok) {
      console.error('[forgot-password] Email error:', (result as { ok: false; error: string }).error);
      return NextResponse.json({ success: false, error: (result as { ok: false; error: string }).error }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'OTP sent to email' });
  } catch (err) {
    console.error('[forgot-password] Unexpected error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
