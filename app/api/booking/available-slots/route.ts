import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const doctor_id = searchParams.get('doctor_id');
    const date = searchParams.get('date'); // YYYY-MM-DD format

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

    // Get day of week (1=Monday, 7=Sunday)
    const selectedDate = new Date(date + 'T00:00:00'); // Add time to avoid timezone issues
    let dayOfWeek = selectedDate.getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday
    
    // Convert JavaScript day (0-6) to database day (1-7)
    // JS: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
    // DB: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat, 7=Sun
    if (dayOfWeek === 0) {
      dayOfWeek = 7; // Sunday
    }
    // dayOfWeek is now correct for database (1-7)

    console.log('Date calculation:', {
      inputDate: date,
      parsedDate: selectedDate.toDateString(),
      jsDayOfWeek: selectedDate.getDay(),
      dbDayOfWeek: dayOfWeek
    });

    // Fetch doctor timing for this day
    const timingUrl = `${supabaseUrl}/rest/v1/doctor_timings?doctor_id=eq.${doctor_id}&day_of_week=eq.${dayOfWeek}`;
    const timingResponse = await fetch(timingUrl, { headers });
    
    if (!timingResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch doctor timings' }, { status: 500 });
    }

    const timings = await timingResponse.json();
    
    console.log('Doctor timings fetched:', timings);
    console.log('Day of week:', dayOfWeek);
    
    if (timings.length === 0) {
      console.log('No timings found for doctor', doctor_id, 'on day', dayOfWeek);
      return NextResponse.json({ 
        success: true, 
        data: [],
        message: 'Doctor not available on this day'
      });
    }

    // Fetch existing bookings for this doctor on this date (EXCLUDE cancelled bookings)
    const bookingsUrl = `${supabaseUrl}/rest/v1/bookings?doctor_id=eq.${doctor_id}&appointment_date=eq.${date}&booking_status=not.eq.Cancelled&select=appointment_time,appointment_end_time,booking_status`;
    const bookingsResponse = await fetch(bookingsUrl, { headers });
    
    if (!bookingsResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch bookings' }, { status: 500 });
    }

    const existingBookings = await bookingsResponse.json();
    console.log('Existing bookings (excluding cancelled):', existingBookings);

    // Generate time slots from all shifts in the day.
    const slots = timings.flatMap((timing: any) =>
      generateTimeSlots(
        timing.start_time,
        timing.end_time,
        timing.break_time,
        timing.slot_duration || 30, // Default to 30 minutes if not set
        existingBookings
      )
    );

    console.log('Generated slots:', slots.length);

    return NextResponse.json({
      success: true,
      data: slots,
      debug: {
        doctor_id,
        date,
        day_of_week: dayOfWeek,
        shifts: timings.map((timing: any) => ({
          start: timing.start_time,
          end: timing.end_time,
          break: timing.break_time,
          duration: timing.slot_duration || 30
        })),
        total_slots: slots.length,
        available_slots: slots.filter(s => s.available).length
      }
    });
  } catch (error: any) {
    console.error('API error:', error);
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
  
  // breakTime is the START time of the break (e.g., "12:00:00" for noon)
  // We assume 1 hour break duration
  const breakStart = breakTime ? timeToMinutes(breakTime) : null;
  const breakEnd = breakStart !== null ? breakStart + 60 : null; // 1 hour break

  console.log('Generating slots:', {
    start: startTime,
    end: endTime,
    breakTime,
    slotDuration,
    startMinutes: start,
    endMinutes: end,
    breakStartMinutes: breakStart,
    breakEndMinutes: breakEnd,
    breakStartFormatted: breakStart !== null ? minutesToTime(breakStart) : null,
    breakEndFormatted: breakEnd !== null ? minutesToTime(breakEnd) : null
  });

  for (let current = start; current < end; current += slotDuration) {
    const slotStart = minutesToTime(current);
    const slotEnd = minutesToTime(current + slotDuration);
    const slotEndMinutes = current + slotDuration;

    // Skip if slot overlaps with break time
    if (breakStart !== null && breakEnd !== null) {
      // Check if this slot overlaps with break time
      // Slot overlaps if: slot_start < break_end AND slot_end > break_start
      if (current < breakEnd && slotEndMinutes > breakStart) {
        console.log(`Skipping slot ${slotStart} - ${slotEnd} (overlaps with break ${minutesToTime(breakStart)} - ${minutesToTime(breakEnd)})`);
        continue;
      }
    }

    // Check if slot is already booked
    const isBooked = existingBookings.some((booking: any) => {
      const bookingStart = timeToMinutes(booking.appointment_time);
      const bookingEnd = timeToMinutes(booking.appointment_end_time);
      // Check if there's any overlap
      return (current < bookingEnd && slotEndMinutes > bookingStart);
    });

    slots.push({
      start_time: slotStart,
      end_time: slotEnd,
      available: !isBooked,
    });
  }

  console.log(`Generated ${slots.length} slots, ${slots.filter(s => s.available).length} available`);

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
