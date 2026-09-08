"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DoctorAppointmentCard } from "@/components/doctor/appointment-card";
import { CalendarDays, Users, Pill, Clock, RefreshCw, CheckCircle2, CalendarClock, Sun, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { formatDisplayTime, formatDateTimeLabel } from "@/lib/booking-reschedule";
import { DashboardStatCard } from "@/components/ui/dashboard-stat-card";

interface BookingSummary {
  id: number;
  booking_reference: string | null;
  customer_name: string;
  customer_id: number;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  booking_status: string | null;
  created_at: string;
  reschedule_request?: {
    requested_date: string | null;
    requested_time: string | null;
    current_date: string | null;
    current_time: string | null;
    reason: string | null;
  } | null;
  last_reschedule?: {
    previous_date: string | null;
    previous_time: string | null;
    current_date: string | null;
    current_time: string | null;
    approved_at: string;
    changed_by: string | null;
    reason: string | null;
  } | null;
  meeting_link?: string | null;
}

export default function DoctorDashboard() {
  const { user, getDoctorId } = useAuth();
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [totalPatients, setTotalPatients] = useState<number>(0);
  const [totalPrescriptions, setTotalPrescriptions] = useState<number>(0);
  const [bookingIdsWithPrescription, setBookingIdsWithPrescription] = useState<Set<number>>(new Set());

  useEffect(() => {
    const loadData = async () => {
      const doctorId = getDoctorId();
      if (!doctorId) return;

      // Bookings for this doctor
      const bookingRes = await fetch(
        `/api/booking/getall?doctor_id=${doctorId}&order_by=appointment`,
      );
      const bookingJson = await bookingRes.json();
      if (bookingJson?.success) {
        setBookings(bookingJson.data as BookingSummary[]);
      }

      // Patients for this doctor
      const patientsRes = await fetch(
        `/api/doctor/getallpatientbydrID?doctor_id=${doctorId}`,
      );
      const patientsJson = await patientsRes.json();
      if (patientsJson?.success) {
        setTotalPatients(patientsJson.data.length || 0);
      }

      // Prescriptions for this doctor
      const rxRes = await fetch(`/api/prescription/getall?doctor_id=${doctorId}`);
      const rxJson = await rxRes.json();
      if (rxJson?.success) {
        const rxList = rxJson.data as any[];
        setTotalPrescriptions(rxList.length || 0);
        const ids = new Set<number>();
        rxList.forEach((p) => {
          if (typeof p.booking_id === "number") {
            ids.add(p.booking_id);
          }
        });
        setBookingIdsWithPrescription(ids);
      }
    };

    loadData();
  }, [getDoctorId]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const todaysBookings = useMemo(
    () => bookings.filter((b) => b.appointment_date === todayIso),
    [bookings, todayIso],
  );

  const appointmentsToday = todaysBookings.length;
  const completedToday = todaysBookings.filter(
    (b) => b.booking_status?.toLowerCase() === "completed",
  ).length;

  const upcoming = useMemo(() => {
    const now = new Date();
    const upcomingList = bookings
      .filter((b) => {
        const dateTime = new Date(`${b.appointment_date}T${b.appointment_time}`);
        return dateTime >= now;
      })
      .sort((a, b) => {
        const da = new Date(`${a.appointment_date}T${a.appointment_time}`).getTime();
        const db = new Date(`${b.appointment_date}T${b.appointment_time}`).getTime();
        return da - db;
      })
      .slice(0, 6);

    return upcomingList.map((b, index) => ({
      id: b.booking_reference || `BK${String(b.id).padStart(6, "0")}`,
      bookingId: b.id,
      customerId: b.customer_id,
      patientName: b.customer_name,
      service: b.service_name,
      date: b.appointment_date,
      time: b.appointment_time,
      status: b.booking_status || "Scheduled",
      isNext: index === 0,
      hasPrescription: bookingIdsWithPrescription.has(b.id),
      requestedDate: b.reschedule_request?.requested_date || null,
      requestedTime: b.reschedule_request?.requested_time || null,
      currentDate: b.appointment_date,
      currentTime: b.appointment_time,
      previousDate: b.last_reschedule?.previous_date || null,
      previousTime: b.last_reschedule?.previous_time || null,
      meetingLink: b.meeting_link || null,
    }));
  }, [bookings, bookingIdsWithPrescription]);

  // All reschedule-related bookings (requested or already rescheduled)
  const rescheduleBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        const s = b.booking_status?.toLowerCase();
        return s === "reschedule requested" || s === "rescheduled";
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }, [bookings]);

  const pendingCount = rescheduleBookings.filter(
    (b) => b.booking_status?.toLowerCase() === "reschedule requested"
  ).length;

  const nextAppointment = upcoming[0];
  const doctorName = user?.doctor?.name || user?.email || "Doctor";
  const router = useRouter();

  const todayFormatted = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  })();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
            <Sun className="h-3.5 w-3.5" />
            {greeting}
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-text-primary">
            {greeting}, {doctorName}
          </h2>
          <p className="text-muted-foreground mt-2">
            Here is an overview of your schedule and patients for today.
          </p>
        </div>
        <div className="portal-card flex items-center gap-3 px-5 py-3.5 !transform-none hover:!transform-none shrink-0 border border-[#e8eceb] bg-white shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
            <CalendarDays className="h-5 w-5 text-slate-700" />
          </div>
          <div>
            <p className="text-xs font-medium text-text-muted">Today</p>
            <p className="text-sm font-semibold text-text-primary">{todayFormatted}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-text-muted" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard
          title="Appointments Today"
          value={String(appointmentsToday)}
          subtitle={
            <span>
              <span className="text-success font-medium">{completedToday} completed</span> so far
            </span>
          }
          icon={CalendarDays}
          iconClassName="text-info"
          iconBgClassName="bg-slate-100"
          onClick={() => router.push("/doctor/bookings?filter=today")}
        />
        <DashboardStatCard
          title="Upcoming Next"
          value={formatDisplayTime(nextAppointment?.time) || "No upcoming"}
          subtitle={nextAppointment?.service || "No upcoming appointments"}
          icon={Clock}
          iconClassName="text-slate-700"
          iconBgClassName="bg-slate-100"
          onClick={() => router.push("/doctor/bookings?filter=upcoming")}
        />
        <DashboardStatCard
          title="Total Patients"
          value={String(totalPatients)}
          subtitle="Patients under your care"
          icon={Users}
          onClick={() => router.push("/doctor/patients")}
        />
        <DashboardStatCard
          title="Prescriptions"
          value={String(totalPrescriptions)}
          subtitle="Total prescriptions you have uploaded"
          icon={Pill}
          iconClassName="text-slate-700"
          iconBgClassName="bg-slate-100"
          onClick={() => router.push("/doctor/prescriptions")}
        />
      </div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="bg-white border border-[#e8eceb] p-1 rounded-xl mb-6 shadow-sm">
          <TabsTrigger
            value="upcoming"
            className="data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-sm rounded-lg px-4 py-2 gap-2 transition-all duration-300"
          >
            <CalendarDays className="h-4 w-4" />
            Upcoming Appointments
          </TabsTrigger>
          <TabsTrigger
            value="reschedules"
            className="data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-sm rounded-lg px-4 py-2 gap-2 transition-all duration-300"
          >
            <RefreshCw className="h-4 w-4" />
            Reschedule Requests
            {pendingCount > 0 && (
              <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-warning/20 text-warning text-xs font-medium">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="mt-0 outline-none">
          {upcoming.length === 0 ? (
            <div className="portal-card flex flex-col items-center justify-center border border-[#e8eceb] bg-white py-20 text-center !transform-none hover:!transform-none shadow-sm">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100">
                <CalendarDays className="h-10 w-10 text-slate-400" />
              </div>
              <p className="text-base font-semibold text-text-primary">No upcoming appointments</p>
              <p className="mt-1 text-sm text-muted-foreground">You don&apos;t have any appointments scheduled for today.</p>
              <button
                onClick={() => router.push("/doctor/calendar")}
                className="portal-pill-btn mt-6 bg-[#1e293b] px-6 py-2.5 text-sm text-white hover:bg-[#0f172a]"
              >
                View Calendar
                <ChevronRight className="portal-arrow h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {upcoming.map((apt) => (
                <DoctorAppointmentCard key={apt.id} appointment={apt} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="reschedules" className="mt-0 outline-none">
          {rescheduleBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 bg-white border border-dashed border-border rounded-xl text-center">
              <CalendarClock className="h-8 w-8 text-muted-foreground mb-3 opacity-40" />
              <p className="text-sm text-muted-foreground">No reschedule requests</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border text-text-secondary">
                    <th className="text-left font-semibold px-5 py-3">Patient</th>
                    <th className="text-left font-semibold px-5 py-3">Service</th>
                    <th className="text-left font-semibold px-5 py-3">Original Date</th>
                    <th className="text-left font-semibold px-5 py-3">Requested Date</th>
                    <th className="text-left font-semibold px-5 py-3">Reason</th>
                    <th className="text-left font-semibold px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {rescheduleBookings.map((b) => {
                    const isPending =
                      b.booking_status?.toLowerCase() === "reschedule requested";
                    const ref =
                      b.booking_reference ||
                      `BK${String(b.id).padStart(6, "0")}`;

                    const originalDate = isPending
                      ? formatDateTimeLabel(
                          b.reschedule_request?.current_date || b.appointment_date,
                          b.reschedule_request?.current_time || b.appointment_time
                        )
                      : formatDateTimeLabel(
                          b.last_reschedule?.previous_date,
                          b.last_reschedule?.previous_time
                        );

                    const requestedDate = isPending
                      ? formatDateTimeLabel(
                          b.reschedule_request?.requested_date,
                          b.reschedule_request?.requested_time
                        )
                      : formatDateTimeLabel(
                          b.last_reschedule?.current_date || b.appointment_date,
                          b.last_reschedule?.current_time || b.appointment_time
                        );

                    const reason = isPending
                      ? b.reschedule_request?.reason
                      : b.last_reschedule?.reason;

                    return (
                      <tr key={b.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-5 py-3.5">
                          <div>
                            <p className="font-medium text-text-primary">
                              {b.customer_name}
                            </p>
                            <p className="text-xs text-muted-foreground font-mono">
                              #{ref}
                            </p>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-text-secondary">
                          {b.service_name || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-text-secondary">
                          {originalDate || "—"}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-primary">
                          {requestedDate || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-muted-foreground max-w-[180px] truncate">
                          {reason || "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          {isPending ? (
                            <Badge className="bg-warning/20 text-warning shadow-none gap-1.5 font-medium">
                              <Clock className="h-3 w-3" />
                              Pending
                            </Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-700 shadow-none gap-1.5 font-medium">
                              <CheckCircle2 className="h-3 w-3" />
                              Accepted
                            </Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
