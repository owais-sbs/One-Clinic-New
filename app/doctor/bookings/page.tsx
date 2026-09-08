import { SharedBookingsTable } from "@/components/bookings/bookings-table";

export default function DoctorBookingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          Bookings
        </h2>
        <p className="text-muted-foreground mt-2">
          View all your scheduled appointments, join meetings, and manage
          patient files.
        </p>
      </div>

      <SharedBookingsTable mode="doctor" />
    </div>
  );
}
