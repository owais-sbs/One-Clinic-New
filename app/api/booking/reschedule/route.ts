import { NextRequest, NextResponse } from 'next/server';
import {
  normalizeTimeValue,
  parseRescheduleMeta,
  serializeRescheduleMeta,
} from '@/lib/booking-reschedule';
import {
  notifyPatientWhatsApp,
  notifyWhatsAppText,
} from '@/lib/whatsapp-booking-notify';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      booking_id,
      new_date,
      new_time,
      new_end_time,
      changed_by,
      reason,
    } = body;

    console.log('Reschedule request:', body);

    // Validate required fields
    if (!booking_id || !new_date || !new_time || !new_end_time || !changed_by) {
      return NextResponse.json(
        { error: 'Missing required fields: booking_id, new_date, new_time, new_end_time, changed_by' },
        { status: 400 }
      );
    }

    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system'
    };

    // Step 1: Fetch the existing booking (with patient + doctor for notifications)
    const bookingUrl = `${supabaseUrl}/rest/v1/bookings?id=eq.${booking_id}&select=*,customers(name,mobile,email),doctors(doctor_name,mobile)`;
    const bookingResponse = await fetch(bookingUrl, { headers });

    if (!bookingResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch booking' }, { status: 500 });
    }

    const bookings = await bookingResponse.json();
    
    if (bookings.length === 0) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const existingBooking = bookings[0];
    const doctor_id = existingBooking.doctor_id;
    const existingMeta = parseRescheduleMeta(existingBooking.notes);

    console.log('Existing booking:', existingBooking);

    // Step 2: Check if the new time slot is available
    // Fetch all bookings for this doctor on the new date (excluding current booking)
    const checkUrl = `${supabaseUrl}/rest/v1/bookings?doctor_id=eq.${doctor_id}&appointment_date=eq.${new_date}&id=neq.${booking_id}&select=appointment_time,appointment_end_time`;
    const checkResponse = await fetch(checkUrl, { headers });

    if (!checkResponse.ok) {
      return NextResponse.json({ error: 'Failed to check availability' }, { status: 500 });
    }

    const existingBookings = await checkResponse.json();

    // Check if new time slot conflicts with any existing booking
    const normalizedNewTime = normalizeTimeValue(new_time);
    const normalizedNewEndTime = normalizeTimeValue(new_end_time);

    if (!normalizedNewTime || !normalizedNewEndTime) {
      return NextResponse.json(
        { error: 'Invalid time format supplied for reschedule' },
        { status: 400 }
      );
    }

    const newStartMinutes = timeToMinutes(normalizedNewTime);
    const newEndMinutes = timeToMinutes(normalizedNewEndTime);

    const hasConflict = existingBookings.some((booking: any) => {
      const bookingStart = timeToMinutes(booking.appointment_time);
      const bookingEnd = timeToMinutes(booking.appointment_end_time);
      // Check if there's any overlap
      return (newStartMinutes < bookingEnd && newEndMinutes > bookingStart);
    });

    if (hasConflict) {
      return NextResponse.json(
        { 
          error: 'Time slot not available', 
          message: 'The selected time slot is already booked by another patient.' 
        },
        { status: 409 }
      );
    }

    const currentDateTime = new Date().toISOString();

    const reasonToStore =
      reason ||
      existingMeta.request?.reason ||
      'Rescheduled by admin';

    const updatedNotes = serializeRescheduleMeta({
      ...existingMeta,
      request: null,
      lastApproved: {
        previous_date: existingBooking.appointment_date || null,
        previous_time: existingBooking.appointment_time || null,
        current_date: new_date,
        current_time: normalizedNewTime,
        approved_at: currentDateTime,
        changed_by,
        reason: reasonToStore,
      },
    });

    // Step 3: Update the booking with new date and time
    const updateUrl = `${supabaseUrl}/rest/v1/bookings?id=eq.${booking_id}`;
    const updateResponse = await fetch(updateUrl, {
      method: 'PATCH',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
      },
      body: JSON.stringify({
        appointment_date: new_date,
        appointment_time: normalizedNewTime,
        appointment_end_time: normalizedNewEndTime,
        booking_status: 'Rescheduled',
        reminder_24h_sent: false,
        reminder_24h_sent_at: null,
        reminder_sent: false,
        reminder_sent_at: null,
        notes: updatedNotes,
        updated_at: currentDateTime,
      }),
    });

    if (!updateResponse.ok) {
      const error = await updateResponse.json();
      console.error('Failed to update booking:', error);
      return NextResponse.json(
        { error: 'Failed to update booking', details: error.message },
        { status: 500 }
      );
    }

    const updatedBooking = await updateResponse.json();

    // Step 4: Log the reschedule in booking_reschedule_logs table
    const logUrl = `${supabaseUrl}/rest/v1/booking_reschedule_logs`;
    const logResponse = await fetch(logUrl, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
      },
      body: JSON.stringify({
        booking_id,
        old_date: existingBooking.appointment_date,
        old_time: existingBooking.appointment_time,
        new_date,
        new_time: normalizedNewTime,
        changed_by,
        reason: reasonToStore,
        created_at: currentDateTime,
      }),
    });

    if (!logResponse.ok) {
      const error = await logResponse.json();
      console.error('Failed to log reschedule:', error);
      // Don't fail the request if logging fails, just log the error
    }

    const cust = existingBooking.customers as
      | { name?: string | null; mobile?: string | null }
      | null
      | undefined;
    const doc = existingBooking.doctors as
      | { doctor_name?: string | null; mobile?: string | null }
      | null
      | undefined;
    const firstName = ((cust?.name || 'there').trim().split(/\s+/)[0] || 'there');
    const ref =
      existingBooking.booking_reference ||
      `BK${String(booking_id).padStart(6, '0')}`;
    const doctorLabel = doc?.doctor_name || 'your doctor';

    await notifyPatientWhatsApp({
      bookingId: Number(booking_id),
      customerId: Number(existingBooking.customer_id),
      phone: cust?.mobile,
      message:
        `Hi ${firstName},\n\n` +
        `Your appointment (${ref}) has been rescheduled.\n\n` +
        `Previous: ${existingBooking.appointment_date} ${existingBooking.appointment_time}\n` +
        `New: ${new_date} ${normalizedNewTime} - ${normalizedNewEndTime}\n` +
        `Doctor: ${doctorLabel}\n\n` +
        `Thank you.`,
    });

    const doctorPhone = (doc?.mobile as string | null | undefined) ?? null;
    if (doctorPhone) {
      await notifyWhatsAppText({
        bookingId: Number(booking_id),
        customerId: Number(existingBooking.customer_id),
        phone: doctorPhone,
        message:
          `Doctor: Rescheduling approved\n` +
          `Ref: ${ref}\n` +
          `Patient: ${firstName}\n` +
          `Previous: ${existingBooking.appointment_date} ${existingBooking.appointment_time}\n` +
          `New: ${new_date} ${normalizedNewTime} - ${normalizedNewEndTime}\n` +
          `${existingBooking.meeting_link ? `Zoom: ${existingBooking.meeting_link}` : ''}\n\n` +
          `Thank you.`,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Appointment rescheduled successfully',
      data: {
        booking: updatedBooking[0],
        old_date: existingBooking.appointment_date,
        old_time: existingBooking.appointment_time,
        new_date,
        new_time: normalizedNewTime,
      },
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
