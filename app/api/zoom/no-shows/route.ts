import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Extract Zoom meeting ID from a join URL like https://zoom.us/j/12345678
function extractMeetingId(meetingLink: string): string | null {
  const match = meetingLink.match(/zoom\.us\/j\/(\d+)/);
  return match ? match[1] : null;
}

async function getZoomAccessToken(): Promise<string> {
  const accountId = process.env.ZOOM_ACCOUNT_ID;
  const clientId = process.env.ZOOM_CLIENT_ID;
  const clientSecret = process.env.ZOOM_CLIENT_SECRET;

  if (!accountId || !clientId || !clientSecret) {
    throw new Error('Missing Zoom OAuth env vars');
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const tokenUrl = `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(accountId)}`;

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });

  if (!res.ok) throw new Error(`Zoom token request failed (${res.status})`);
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error('Zoom token response missing access_token');
  return json.access_token;
}

async function getZoomParticipants(
  meetingId: string,
  accessToken: string
): Promise<{ name: string; user_email: string; duration: number }[]> {
  // Use the Reports API for past meetings
  const url = `https://api.zoom.us/v2/report/meetings/${meetingId}/participants?page_size=300`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) return []; // Meeting may not have ended yet or no data
  const json = (await res.json()) as {
    participants?: { name: string; user_email: string; duration: number }[];
  };
  return json.participants || [];
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const doctor_id = searchParams.get('doctor_id');

    const supabaseHeaders = {
      apikey: supabaseAnonKey!,
      Authorization: `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    // Fetch past bookings that have a meeting link and are confirmed/completed/rescheduled
    const today = new Date().toISOString().split('T')[0];
    let bookingsUrl =
      `${supabaseUrl}/rest/v1/bookings` +
      `?select=id,booking_reference,customer_id,doctor_id,appointment_date,appointment_time,booking_status,meeting_link,customers(name,email),doctors(doctor_name)` +
      `&appointment_date=lt.${today}` +
      `&meeting_link=not.is.null` +
      `&order=appointment_date.desc`;

    if (doctor_id) {
      bookingsUrl += `&doctor_id=eq.${doctor_id}`;
    }

    const bookingsRes = await fetch(bookingsUrl, { headers: supabaseHeaders });
    if (!bookingsRes.ok) {
      return NextResponse.json({ error: 'Failed to fetch bookings' }, { status: 500 });
    }

    const bookings = (await bookingsRes.json()) as Array<{
      id: number;
      booking_reference: string | null;
      customer_id: number;
      doctor_id: number;
      appointment_date: string;
      appointment_time: string;
      booking_status: string | null;
      meeting_link: string | null;
      customers?: { name?: string; email?: string } | null;
      doctors?: { doctor_name?: string } | null;
    }>;

    if (bookings.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    // Get Zoom token once for all requests
    let accessToken: string;
    try {
      accessToken = await getZoomAccessToken();
    } catch {
      return NextResponse.json({ error: 'Zoom authentication failed' }, { status: 500 });
    }

    const noShowResults = await Promise.all(
      bookings.map(async (booking) => {
        const meetingId = booking.meeting_link
          ? extractMeetingId(booking.meeting_link)
          : null;

        if (!meetingId) return null;

        const participants = await getZoomParticipants(meetingId, accessToken);

        const doctorName = booking.doctors?.doctor_name || 'Unknown Doctor';
        const patientName = booking.customers?.name || 'Unknown Patient';
        const patientEmail = booking.customers?.email || '';

        // Check join status: a participant with duration > 0 actually joined
        const joined = participants.filter((p) => p.duration > 0);
        const joinedEmails = joined.map((p) => p.user_email?.toLowerCase());
        const joinedNames = joined.map((p) => p.name?.toLowerCase());

        const doctorJoined =
          joinedNames.some((n) => n.includes(doctorName.toLowerCase().split(' ')[0])) ||
          joined.length > 0; // fallback: if anyone joined, assume doctor was one

        const patientJoined =
          joinedEmails.some((e) => e === patientEmail.toLowerCase()) ||
          joinedNames.some((n) => n.includes(patientName.toLowerCase().split(' ')[0]));

        const neitherJoined = joined.length === 0;
        const onlyDoctorMissed = patientJoined && !doctorJoined;
        const onlyPatientMissed = doctorJoined && !patientJoined;

        // Only include if someone didn't join
        if (!neitherJoined && !onlyDoctorMissed && !onlyPatientMissed) return null;

        let noShowType: 'both' | 'doctor' | 'patient';
        if (neitherJoined) noShowType = 'both';
        else if (onlyDoctorMissed) noShowType = 'doctor';
        else noShowType = 'patient';

        return {
          id: booking.id,
          booking_reference:
            booking.booking_reference ||
            `BK${String(booking.id).padStart(6, '0')}`,
          customer_id: booking.customer_id,
          doctor_id: booking.doctor_id,
          doctor_name: doctorName,
          patient_name: patientName,
          patient_email: patientEmail,
          appointment_date: booking.appointment_date,
          appointment_time: booking.appointment_time,
          booking_status: booking.booking_status,
          meeting_link: booking.meeting_link,
          no_show_type: noShowType,
          participants_count: joined.length,
        };
      })
    );

    const filtered = noShowResults.filter(Boolean);

    return NextResponse.json({ success: true, data: filtered });
  } catch (error: unknown) {
    const details = error instanceof Error ? error.message : String(error);
    console.error('No-shows API error:', error);
    return NextResponse.json({ error: 'Internal server error', details }, { status: 500 });
  }
}
