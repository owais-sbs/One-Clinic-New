"use client";

import { useState, useEffect } from "react";
import { AppointmentCard } from "@/components/admin/appointment-card";
import { LogTable } from "@/components/admin/log-table";
import { RescheduleDialog } from "@/components/admin/reschedule-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, CalendarClock, ScrollText, UserX, AlertTriangle, Eye, X, LayoutGrid, List, FileText, Video, CalendarCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { formatDisplayDate, formatDisplayTime } from "@/lib/booking-reschedule";

type NoShowRow = {
  id: number;
  booking_reference: string;
  customer_id: number;
  doctor_name: string;
  patient_name: string;
  patient_email: string;
  appointment_date: string;
  appointment_time: string;
  booking_status: string | null;
  meeting_link: string | null;
  no_show_type: "both" | "doctor" | "patient";
  participants_count: number;
};

interface Booking {
  id: number;
  booking_reference: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  customer_mobile: string;
  doctor_id: number;
  doctor_name: string;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  appointment_end_time: string;
  booking_status: string;
  payment_status: string;
  notes: string | null;
  zoom_link: string | null;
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
  created_at: string;
}

export default function ReschedulesPage() {
  const [search, setSearch] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const [activeTab, setActiveTab] = useState("appointments");
  const [listRescheduleAppointment, setListRescheduleAppointment] = useState<{
    id: string; bookingId: number; customerId: number; patientName: string;
    doctorName: string; doctorId: number; service: string; date: string; time: string;
    status: string; zoomLink?: string | null; requestedDate?: string | null;
    requestedTime?: string | null; currentDateRaw?: string | null;
    currentTimeRaw?: string | null; previousDate?: string | null; previousTime?: string | null;
  } | null>(null);
  const router = useRouter();

  const todayStr = new Date().toISOString().split("T")[0];

  const setToday = () => {
    setDateFrom(todayStr);
    setDateTo(todayStr);
  };

  const clearDates = () => {
    setDateFrom("");
    setDateTo("");
  };
  const [noShowRows, setNoShowRows] = useState<NoShowRow[]>([]);
  const [noShowsLoading, setNoShowsLoading] = useState(false);
  const [noShowsError, setNoShowsError] = useState<string | null>(null);
  const [noShowsFetched, setNoShowsFetched] = useState(false);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/booking/getall");
      if (response.ok) {
        const result = await response.json();
        setBookings(result.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch bookings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNoShows = async () => {
    setNoShowsLoading(true);
    setNoShowsError(null);
    try {
      const res = await fetch("/api/zoom/no-shows");
      const result = await res.json();
      if (!result?.success) {
        setNoShowsError(result?.error || "Failed to load no-show data.");
        return;
      }
      setNoShowRows(result.data as NoShowRow[]);
      setNoShowsFetched(true);
    } catch {
      setNoShowsError("Failed to load no-show data.");
    } finally {
      setNoShowsLoading(false);
    }
  };

  const filteredAppointments = bookings.filter(
    (booking) =>
      (booking.customer_name.toLowerCase().includes(search.toLowerCase()) ||
        booking.doctor_name.toLowerCase().includes(search.toLowerCase()) ||
        booking.booking_reference.toLowerCase().includes(search.toLowerCase())) &&
      (!dateFrom || booking.appointment_date >= dateFrom) &&
      (!dateTo || booking.appointment_date <= dateTo),
  );

  const pendingCount = bookings.filter(
    (b) => b.booking_status === "Reschedule Requested",
  ).length;

  const rescheduledCount = bookings.filter(
    (b) => b.booking_status === "Rescheduled" || b.booking_status === "Reschedule Requested",
  ).length;

  const noShowLabel = (type: NoShowRow["no_show_type"]) => {
    if (type === "both") return { label: "Neither joined", cls: "bg-danger/20 text-danger" };
    if (type === "doctor") return { label: "Doctor didn't join", cls: "bg-warning/20 text-warning" };
    return { label: "Patient didn't join", cls: "bg-orange-100 text-orange-700" };
  };

  // Transform booking data to match AppointmentCard expected format
  const transformedAppointments = filteredAppointments.map((booking) => ({
    id: booking.booking_reference,
    bookingId: booking.id,
    customerId: booking.customer_id,
    patientName: booking.customer_name,
    doctorName: booking.doctor_name,
    service: booking.service_name,
    date: formatDisplayDate(booking.appointment_date) || booking.appointment_date,
    time: formatDisplayTime(booking.appointment_time) || booking.appointment_time,
    status:
      booking.booking_status === "Reschedule Requested"
        ? "Pending Reschedule"
        : booking.booking_status,
    doctorId: booking.doctor_id,
    zoomLink: booking.zoom_link,
    requestedDate: booking.reschedule_request?.requested_date || null,
    requestedTime: booking.reschedule_request?.requested_time || null,
    currentDateRaw: booking.reschedule_request?.current_date || booking.appointment_date,
    currentTimeRaw: booking.reschedule_request?.current_time || booking.appointment_time,
    previousDate: booking.last_reschedule?.previous_date || null,
    previousTime: booking.last_reschedule?.previous_time || null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          Booking Management
        </h2>
        <p className="text-muted-foreground mt-2">
          Manage existing appointments, handle reschedule requests, and view the
          audit log.
        </p>
      </div>

      <Tabs defaultValue="appointments" className="w-full mt-2" onValueChange={setActiveTab}>
        <div className="flex flex-col gap-3 mb-6">
          {/* Row 1: Search (left) + Filters (right) */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="relative w-130">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patients, doctors, or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-white shadow-sm border-border h-9"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant={dateFrom === todayStr && dateTo === todayStr ? "default" : "outline"}
                size="sm"
                onClick={setToday}
                className="h-9 text-sm shrink-0"
              >
                Today
              </Button>
              <div className="flex items-center gap-1.5">
                <label className="text-sm text-muted-foreground whitespace-nowrap">From</label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="bg-white w-32 text-sm h-9"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <label className="text-sm text-muted-foreground whitespace-nowrap">To</label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="bg-white w-32 text-sm h-9"
                />
              </div>
              {(dateFrom || dateTo) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearDates}
                  className="h-9 px-2 text-muted-foreground hover:text-foreground shrink-0"
                >
                  <X className="h-4 w-4" />
                  Clear
                </Button>
              )}
              <div className="flex items-center border border-border rounded-md overflow-hidden bg-white shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("card")}
                  className={`h-9 w-9 p-0 rounded-none border-0 ${viewMode === "card" ? "bg-muted text-primary" : "text-muted-foreground"}`}
                  title="Card view"
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <div className="w-px h-5 bg-border" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className={`h-9 w-9 p-0 rounded-none border-0 ${viewMode === "list" ? "bg-muted text-primary" : "text-muted-foreground"}`}
                  title="List view"
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Row 2: Tabs — left-aligned */}
          <TabsList className="bg-muted p-1 rounded-lg w-fit">
              <TabsTrigger
                value="appointments"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-4 py-2 gap-2"
              >
                <CalendarClock className="h-4 w-4" />
                Overview
                {pendingCount > 0 && (
                  <span className="ml-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-warning/20 text-warning text-xs font-medium">
                    {pendingCount}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger
                value="logs"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-4 py-2 gap-2"
              >
                <ScrollText className="h-4 w-4" />
                Audit Log
              </TabsTrigger>
              <TabsTrigger
                value="no-shows"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-4 py-2 gap-2"
                onClick={() => { if (!noShowsFetched) fetchNoShows(); }}
              >
                <UserX className="h-4 w-4" />
                Abandoned
              </TabsTrigger>
              <TabsTrigger
                value="rescheduled"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-4 py-2 gap-2"
              >
                <CalendarCheck className="h-4 w-4" />
                Rescheduled
                {rescheduledCount > 0 && (
                  <span className="ml-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-medium">
                    {rescheduledCount}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
        </div>

        <TabsContent value="appointments" className="mt-0 outline-none">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading appointments...</p>
              </div>
            </div>
          ) : filteredAppointments.length > 0 ? (
            viewMode === "card" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-5">
                {transformedAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment as any}
                    onRescheduleSuccess={fetchBookings}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow className="border-border hover:bg-muted">
                      <TableHead className="font-semibold text-text-secondary">Patient</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Booking</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Service</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Date & Time</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Doctor</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Status</TableHead>
                      <TableHead className="text-right font-semibold text-text-secondary">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transformedAppointments.map((appointment) => {
                      const hasPending = appointment.status === "Pending Reschedule";
                      const getStatusColor = (status: string) => {
                        switch (status) {
                          case "Upcoming": return "bg-info/20 text-info";
                          case "Pending Reschedule": return "bg-warning/20 text-warning";
                          case "Rescheduled": return "bg-primary/10 text-primary";
                          case "Completed": return "bg-green-100 text-green-700";
                          case "Cancelled": return "bg-danger/20 text-danger";
                          default: return "bg-muted text-text-secondary";
                        }
                      };
                      return (
                        <TableRow
                          key={appointment.id}
                          className={`border-border/50 ${hasPending ? "bg-warning/5" : ""}`}
                        >
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <Avatar className="h-8 w-8 border border-border/50">
                                <AvatarFallback className="bg-primary/5 text-primary text-xs font-semibold">
                                  {appointment.patientName.split(" ").map((n: string) => n[0]).join("").substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium text-text-primary text-sm">{appointment.patientName}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs bg-muted px-1.5 py-0.5 rounded text-text-secondary font-medium">#{appointment.id}</span>
                          </TableCell>
                          <TableCell className="text-sm text-text-secondary">{appointment.service}</TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-text-primary">{appointment.date}</span>
                              <span className="text-xs text-muted-foreground">{appointment.time}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-text-secondary">{appointment.doctorName}</TableCell>
                          <TableCell>
                            <Badge className={`${getStatusColor(appointment.status)} shadow-none text-xs font-medium`}>
                              {appointment.status === "Pending Reschedule" ? "Reschedule Requested" : appointment.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 gap-1.5 text-xs text-text-muted"
                                onClick={() => router.push(`/admin/prescriptions?bookingId=${appointment.bookingId}&customerId=${appointment.customerId}`)}
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Rx
                              </Button>
                              {appointment.zoomLink && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 gap-1.5 text-xs text-blue-600"
                                  onClick={() => window.open(appointment.zoomLink!, "_blank")}
                                >
                                  <Video className="h-3.5 w-3.5" />
                                  Join
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 gap-1.5 text-xs text-text-muted"
                                onClick={() => router.push(`/admin/customers/${appointment.customerId}`)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View
                              </Button>
                              {appointment.status === "Pending Reschedule" && (
                                <button
                                  onClick={() => setListRescheduleAppointment(appointment)}
                                  className="bg-green-600 text-white px-3 py-1 rounded-md text-sm hover:bg-green-700 transition"
                                >
                                  Approve
                                </button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )
          ) : (
            <div className="flex flex-col items-center justify-center py-16 bg-white border border-border border-dashed rounded-xl text-center">
              <div className="bg-muted p-4 rounded-full mb-4">
                <CalendarClock className="h-8 w-8 text-text-muted" />
              </div>
              <h3 className="text-lg font-medium text-text-primary mb-1">
                No appointments found
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                We couldn't find any appointments matching your search criteria.
                Try adjusting your filters.
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="logs" className="mt-0 outline-none">
          <div className="bg-white rounded-xl shadow-sm border border-border p-6">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-text-primary border-b pb-3 border-border/50">
                Full Activity Audit Log
              </h3>
              <p className="text-sm text-muted-foreground mt-2">
                Every booking event — created, rescheduled, meeting joined/ended, prescription added, completed, cancelled.
              </p>
            </div>
            <LogTable viewMode={viewMode} />
          </div>
        </TabsContent>

        <TabsContent value="no-shows" className="mt-0 outline-none">
          <div className="bg-white rounded-xl shadow-sm border border-border overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-2 text-sm font-medium text-text-secondary">
                <AlertTriangle className="h-4 w-4 text-danger" />
                Zoom Abandoned Appointments Log
              </div>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={fetchNoShows} disabled={noShowsLoading}>
                {noShowsLoading ? "Checking..." : "Refresh"}
              </Button>
            </div>

            {noShowsLoading ? (
              <div className="p-12 text-center text-muted-foreground text-sm">Checking Zoom participant data...</div>
            ) : noShowsError ? (
              <div className="p-12 text-center text-danger text-sm">{noShowsError}</div>
            ) : noShowRows.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground text-sm">No no-shows detected in past appointments.</div>
            ) : viewMode === "card" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                {noShowRows.map((row) => {
                  const { label, cls } = noShowLabel(row.no_show_type);
                  return (
                    <div key={row.id} className="bg-danger/5 border border-danger/20 rounded-xl p-4 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs bg-muted px-2 py-0.5 rounded font-medium text-text-secondary">{row.booking_reference}</span>
                        <Badge className={`${cls} shadow-none text-xs font-medium`}>
                          <UserX className="h-3 w-3 mr-1" />{label}
                        </Badge>
                      </div>
                      <div>
                        <p className="font-semibold text-text-primary">{row.patient_name}</p>
                        <p className="text-xs text-muted-foreground">{row.patient_email}</p>
                      </div>
                      <div className="flex items-center justify-between text-sm text-text-secondary">
                        <span>Dr. {row.doctor_name}</span>
                        <span className="text-xs">{row.participants_count === 0 ? "0 joined" : `${row.participants_count} joined`}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{row.appointment_date} · {row.appointment_time}</p>
                      <Button variant="outline" size="sm" className="h-7 text-xs w-full" asChild>
                        <Link href={`/admin/customers/${row.customer_id}`}>
                          <Eye className="h-3.5 w-3.5 mr-1" />View Patient
                        </Link>
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow className="border-border hover:bg-muted">
                    <TableHead className="font-semibold text-text-secondary">Booking</TableHead>
                    <TableHead className="font-semibold text-text-secondary">Patient</TableHead>
                    <TableHead className="font-semibold text-text-secondary">Doctor</TableHead>
                    <TableHead className="font-semibold text-text-secondary">Date &amp; Time</TableHead>
                    <TableHead className="font-semibold text-text-secondary">No-Show</TableHead>
                    <TableHead className="font-semibold text-text-secondary">Participants</TableHead>
                    <TableHead className="text-right font-semibold text-text-secondary">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {noShowRows.map((row) => {
                    const { label, cls } = noShowLabel(row.no_show_type);
                    return (
                      <TableRow key={row.id} className="border-border/50 bg-danger/5">
                        <TableCell className="font-medium text-text-secondary">{row.booking_reference}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-text-primary">{row.patient_name}</span>
                            <span className="text-xs text-muted-foreground">{row.patient_email}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-text-secondary">{row.doctor_name}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-text-primary">{row.appointment_date}</span>
                            <span className="text-xs text-muted-foreground">{row.appointment_time}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${cls} shadow-none font-medium`}>
                            <UserX className="h-3 w-3 mr-1" />{label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-text-secondary text-sm">
                          {row.participants_count === 0 ? "0 joined" : `${row.participants_count} joined`}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-text-muted" asChild>
                            <Link href={`/admin/customers/${row.customer_id}`}>
                              <Eye className="h-3.5 w-3.5" />View
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        <TabsContent value="rescheduled" className="mt-0 outline-none">
          {(() => {
            const rescheduledList = transformedAppointments.filter(
              (a) => a.status === "Rescheduled" || a.status === "Pending Reschedule",
            );
            const getStatusColor = (status: string) => {
              if (status === "Pending Reschedule") return "bg-warning/20 text-warning";
              if (status === "Rescheduled") return "bg-primary/10 text-primary";
              return "bg-muted text-text-secondary";
            };
            return rescheduledList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 bg-white border border-border border-dashed rounded-xl text-center">
                <div className="bg-muted p-4 rounded-full mb-4">
                  <CalendarCheck className="h-8 w-8 text-text-muted" />
                </div>
                <h3 className="text-lg font-medium text-text-primary mb-1">No rescheduled appointments</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  There are no rescheduled or pending reschedule appointments at the moment.
                </p>
              </div>
            ) : viewMode === "card" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-5">
                {rescheduledList.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment as any}
                    onRescheduleSuccess={fetchBookings}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-border overflow-hidden">
                <div className="flex items-center gap-2 px-6 py-4 border-b border-border">
                  <CalendarCheck className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium text-text-secondary">
                    {rescheduledList.length} rescheduled appointment{rescheduledList.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow className="border-border hover:bg-muted">
                      <TableHead className="font-semibold text-text-secondary">Patient</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Booking</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Service</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Date & Time</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Doctor</TableHead>
                      <TableHead className="font-semibold text-text-secondary">Status</TableHead>
                      <TableHead className="text-right font-semibold text-text-secondary">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rescheduledList.map((appointment) => (
                      <TableRow key={appointment.id} className="border-border/50">
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-8 w-8 border border-border/50">
                              <AvatarFallback className="bg-primary/5 text-primary text-xs font-semibold">
                                {appointment.patientName.split(" ").map((n: string) => n[0]).join("").substring(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-text-primary text-sm">{appointment.patientName}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs bg-muted px-1.5 py-0.5 rounded text-text-secondary font-medium">#{appointment.id}</span>
                        </TableCell>
                        <TableCell className="text-sm text-text-secondary">{appointment.service}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-text-primary">{appointment.date}</span>
                            <span className="text-xs text-muted-foreground">{appointment.time}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-text-secondary">{appointment.doctorName}</TableCell>
                        <TableCell>
                          <Badge className={`${getStatusColor(appointment.status)} shadow-none text-xs font-medium`}>
                            {appointment.status === "Pending Reschedule" ? "Reschedule Requested" : appointment.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 gap-1.5 text-xs text-text-muted"
                              onClick={() => router.push(`/admin/prescriptions?bookingId=${appointment.bookingId}&customerId=${appointment.customerId}`)}
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Rx
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 gap-1.5 text-xs text-text-muted"
                              onClick={() => router.push(`/admin/customers/${appointment.customerId}`)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            );
          })()}
        </TabsContent>
      </Tabs>
      {listRescheduleAppointment && (
        <RescheduleDialog
          open={!!listRescheduleAppointment}
          onOpenChange={(open) => { if (!open) setListRescheduleAppointment(null); }}
          appointment={listRescheduleAppointment}
          onSuccess={() => { setListRescheduleAppointment(null); fetchBookings(); }}
        />
      )}
    </div>
  );
}
