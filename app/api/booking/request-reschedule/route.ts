import { NextRequest, NextResponse } from 'next/server';
import {
  parseRescheduleMeta,
  serializeRescheduleMeta,
} from '@/lib/booking-reschedule';
import {
  fetchWhatsAppConfigRow,
} from '@/lib/whatsapp-settings';
import { notifyWhatsAppText } from '@/lib/whatsapp-booking-notify';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { booking_id, proposed_date, proposed_time, reason } = body;

    if (!booking_id) {
      return NextResponse.json(
        { error: 'Missing required field: booking_id' },
        { status: 400 }
      );
    }

    const headers = {
      'apikey': supabaseAnonKey as string,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system',
    };

    const bookingUrl = `${supabaseUrl}/rest/v1/bookings?id=eq.${booking_id}&select=id,customer_id,doctor_id,appointment_date,appointment_time,notes,booking_reference,customers(name,mobile),doctors(doctor_name)`;
    const bookingResponse = await fetch(bookingUrl, {
      method: 'GET',
      headers,
    });

    if (!bookingResponse.ok) {
      const error = await bookingResponse.json();
      console.error('Failed to fetch booking for reschedule request:', error);
      return NextResponse.json(
        { error: 'Failed to request reschedule', details: error },
        { status: 500 }
      );
    }

    const bookings = await bookingResponse.json();
    const existingBooking = bookings?.[0];

    if (!existingBooking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    const existingMeta = parseRescheduleMeta(existingBooking.notes);
    const notesValue = serializeRescheduleMeta({
      ...existingMeta,
      request: {
        requested_at: new Date().toISOString(),
        requested_date: proposed_date || null,
        requested_time: proposed_time || null,
        current_date: existingBooking.appointment_date || null,
        current_time: existingBooking.appointment_time || null,
        reason: reason || null,
      },
    });

    const updateUrl = `${supabaseUrl}/rest/v1/bookings?id=eq.${booking_id}`;
    const updateResponse = await fetch(updateUrl, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        booking_status: 'Reschedule Requested',
        notes: notesValue,
        updated_at: new Date().toISOString(),
      }),
    });

    if (!updateResponse.ok) {
      const error = await updateResponse.json();
      console.error('Failed to update booking status:', error);
      return NextResponse.json(
        { error: 'Failed to request reschedule', details: error },
        { status: 500 }
      );
    }

    const cust = existingBooking.customers as
      | { name?: string | null; mobile?: string | null }
      | null
      | undefined;
    const firstName = ((cust?.name || 'there').trim().split(/\s+/)[0] || 'there');
    const ref =
      existingBooking.booking_reference ||
      `BK${String(booking_id).padStart(6, '0')}`;

    const waConfigRow = await fetchWhatsAppConfigRow();
    const adminPhone = waConfigRow?.admin_phone || waConfigRow?.owner_phone;
    const doctorName = (existingBooking.doctors as { doctor_name?: string } | null)?.doctor_name || 'Doctor';

    await notifyWhatsAppText({
      bookingId: Number(booking_id),
      customerId: Number(existingBooking.customer_id),
      phone: adminPhone,
      message:
        `Admin: Reschedule requested\n` +
        `Ref: ${ref}\n` +
        `Patient: ${firstName}\n` +
        `Doctor: ${doctorName}\n` +
        `Current slot: ${existingBooking.appointment_date} ${existingBooking.appointment_time}\n` +
        (proposed_date && proposed_time ? `Requested: ${proposed_date} ${proposed_time}\n` : '') +
        (reason ? `Reason: ${reason}\n` : '') +
        `\nPlease review and approve/reject.`,
    });

    return NextResponse.json({
      success: true,
      message: 'Reschedule request submitted. Awaiting admin approval.',
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
