import { BookingCalendar } from "@/components/calendar/booking-calendar";

export default function AdminCalendarPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">Calendar</h2>
        <p className="text-muted-foreground mt-2">
          View all appointments across all doctors by day.
        </p>
      </div>
      <BookingCalendar mode="admin" />
    </div>
  );
}
