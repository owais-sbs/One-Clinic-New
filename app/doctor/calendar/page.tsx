"use client";

import { useAuth } from "@/lib/auth-context";
import { BookingCalendar } from "@/components/calendar/booking-calendar";

export default function DoctorCalendarPage() {
  const { getDoctorId } = useAuth();
  const doctorId = getDoctorId();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">My Calendar</h2>
        <p className="text-muted-foreground mt-2">
          View your appointments by day.
        </p>
      </div>
      <BookingCalendar mode="doctor" doctorId={doctorId} />
    </div>
  );
}
