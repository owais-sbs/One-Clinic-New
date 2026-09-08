import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Enhanced Available Slots API - Version 2
 * 
 * This version provides better handling of cancelled bookings and more filtering options.
 * 
 * Query Parameters:
 * - doctor_id (required): Doctor ID
 * - date (required): Date in YYYY-MM-DD format
 * - include_cancelled (optional): Include cancelled bookings in slot calculation (default: false)
 * 
 * Only counts these booking statuses as "occupied":
 * - Confirmed
 * - Rescheduled
 * - Completed
 * 
 * Does NOT count these as occupied (slots remain available):
 * - Cancelled
 * - No-show
 * - Failed
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const doctor_id = searchParams.get('doctor_id');
    const date = searchParams.get('date');
    const includeCancelled = searchParams.get('include_cancelled') === 'true';

    if (!doctor_id || !date) {
      return NextResponse.json(
        { error: 'Missing required parameters: doctor_id, date' },
        { status: 400 }
      );
    }

    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    // Get day of week
    const selectedDate = new Date(date + 'T00:00:00');
    let dayOfWeek = selectedDate.getDay();
    if (dayOfWeek === 0) {
      dayOfWeek = 7; // Sunday
    }

    console.log('V2 API - Date calculation:', {
      inputDate: date,
      parsedDate: selectedDate.toDateString(),
      dbDayOfWeek: dayOfWeek,
      includeCancelled
    });

    // Fetch doctor timing
    const timingUrl = `${supabaseUrl}/rest/v1/doctor_timings?doctor_id=eq.${doctor_id}&day_of_week=eq.${dayOfWeek}`;
    const timingResponse = await fetch(timingUrl, { headers });
    
    if (!timingResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch doctor timings' }, { status: 500 });
    }

    const timings = await timingResponse.json();
    
    if (timings.length === 0) {
      return NextResponse.json({ 
        success: true, 
        data: [],
        message: 'Doctor not available on this day'
      });
    }

    // Fetch bookings - ONLY count active bookings as occupied
    // Active statuses: Confirmed, Rescheduled, Completed
    // Inactive statuses (slots available): Cancelled, No-show, Failed
    let bookingsUrl = `${supabaseUrl}/rest/v1/bookings?doctor_id=eq.${doctor_id}&appointment_date=eq.${date}`;
    
    if (!includeCancelled) {
      // Only include bookings that actually occupy the slot
      bookingsUrl += `&booking_status=in.(Confirmed,Rescheduled,Completed)`;
    }
    
    bookingsUrl += `&select=appointment_time,appointment_end_time,booking_status`;
    
    const bookingsResponse = await fetch(bookingsUrl, { headers });
    
    if (!bookingsResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch bookings' }, { status: 500 });
    }

    const existingBookings = await bookingsResponse.json();
    
    console.log('V2 API - Bookings query:', bookingsUrl);
    console.log('V2 API - Active bookings found:', existingBookings.length);
    console.log('V2 API - Booking statuses:', existingBookings.map((b: any) => b.booking_status));

    // Generate time slots
    const slots = timings.flatMap((timing: any) =>
      generateTimeSlots(
        timing.start_time,
        timing.end_time,
        timing.break_time,
        timing.slot_duration || 30,
        existingBookings
      )
    );

    return NextResponse.json({
      success: true,
      data: slots,
      debug: {
        doctor_id,
        date,
        day_of_week: dayOfWeek,
        include_cancelled: includeCancelled,
        active_bookings_count: existingBookings.length,
        active_booking_statuses: existingBookings.map((b: any) => b.booking_status),
        shifts: timings.map((timing: any) => ({
          start: timing.start_time,
          end: timing.end_time,
          break: timing.break_time,
          duration: timing.slot_duration || 30
        })),
        total_slots: slots.length,
        available_slots: slots.filter(s => s.available).length,
        occupied_slots: slots.filter(s => !s.available).length
      }
    });
  } catch (error: any) {
    console.error('V2 API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

function generateTimeSlots(
  startTime: string,
  endTime: string,
  breakTime: string | null,
  slotDuration: number,
  existingBookings: any[]
) {
  const slots = [];
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  
  const breakStart = breakTime ? timeToMinutes(breakTime) : null;
  const breakEnd = breakStart !== null ? breakStart + 60 : null;

  for (let current = start; current < end; current += slotDuration) {
    const slotStart = minutesToTime(current);
    const slotEnd = minutesToTime(current + slotDuration);
    const slotEndMinutes = current + slotDuration;

    // Skip break time
    if (breakStart !== null && breakEnd !== null) {
      if (current < breakEnd && slotEndMinutes > breakStart) {
        continue;
      }
    }

    // Check if slot is booked by an ACTIVE booking
    const isBooked = existingBookings.some((booking: any) => {
      const bookingStart = timeToMinutes(booking.appointment_time);
      const bookingEnd = timeToMinutes(booking.appointment_end_time);
      return (current < bookingEnd && slotEndMinutes > bookingStart);
    });

    slots.push({
      start_time: slotStart,
      end_time: slotEnd,
      available: !isBooked,
    });
  }

  return slots;
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`;
}
