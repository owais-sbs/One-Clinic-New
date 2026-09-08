"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Users,
  Stethoscope,
  CalendarCheck,
  ClockAlert,
  ArrowUpRight,
  ArrowDownRight,
  CalendarPlus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";

const COLORS = ["#2CBFAE", "#5AA9E6", "#F4B860", "#F7A6A0"];

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatActivityDate(dateStr: string) {
  if (!dateStr) return "—";
  const today = new Date();
  const eventDate = new Date(dateStr);
  if (isNaN(eventDate.getTime())) return "Invalid date";
  today.setHours(0, 0, 0, 0);
  eventDate.setHours(0, 0, 0, 0);
  const diffMs = today.getTime() - eventDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === -1) return "Tomorrow";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays <= 7) return `${diffDays} days ago`;
  return eventDate.toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

const activityStatusColor = (status: string) => {
  const s = status?.toLowerCase();
  if (s === "confirmed" || s === "scheduled" || s === "waiting") return "bg-success/20 text-success";
  if (s === "completed") return "bg-info/20 text-info";
  if (s === "reschedule requested") return "bg-warning/20 text-warning";
  if (s === "cancelled") return "bg-danger/20 text-danger";
  return "bg-muted text-muted-foreground";
};

const activityInitials = (name: string) =>
  (name ?? "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

type BookingRow = {
  id: number;
  booking_reference: string | null;
  customer_id: number;
  customer_name: string;
  doctor_name: string;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  booking_status: string | null;
  created_at: string;
  reschedule_logs?: {
    id: number;
    booking_id: number;
    old_date: string | null;
    old_time: string | null;
    new_date: string | null;
    new_time: string | null;
    changed_by: string | null;
    reason: string | null;
    created_at: string;
  }[];
};

type ActivityEvent = {
  key: string;
  type: "created" | "rescheduled" | "completed" | "cancelled" | "other";
  bookingId: number;
  customerId: number;
  customerName: string;
  bookingRef: string;
  detail: string;
  rawTime: string;
  status: string;
};

const EVENT_ICON = {
  created: CalendarPlus,
  rescheduled: RefreshCw,
  completed: CheckCircle2,
  cancelled: XCircle,
  other: Clock,
};

const EVENT_DOT: Record<string, string> = {
  created: "bg-blue-500",
  rescheduled: "bg-yellow-500",
  completed: "bg-green-500",
  cancelled: "bg-red-500",
  other: "bg-gray-400",
};

export default function AdminDashboardPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activityVisible, setActivityVisible] = useState(10);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [custRes, docRes, bookRes] = await Promise.all([
          fetch("/api/customer/getall"),
          fetch("/api/doctor/getall"),
          fetch("/api/booking/getall"),
        ]);
        const custJson = await custRes.json();
        const docJson = await docRes.json();
        const bookJson = await bookRes.json();
        if (custJson?.success) setCustomers(custJson.data || []);
        if (docJson?.success) setDoctors(docJson.data || []);
        if (bookJson?.success) setBookings(bookJson.data || []);
      } catch (e) {
        console.error("Admin dashboard fetch error:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const applyDateFilter = () => {
    if (startDate && endDate) {
      if (new Date(startDate) > new Date(endDate)) {
        alert("From Date cannot be greater than To Date");
        return;
      }
    }
  };

  const resetFilter = () => {
    setStartDate("");
    setEndDate("");
  };

  const filteredBookings = useMemo(() => {
    if (!startDate && !endDate) return bookings;
    return bookings.filter((b) => {
      const bookingDate = new Date(b.appointment_date);
      if (startDate && bookingDate < new Date(startDate)) return false;
      if (endDate && bookingDate > new Date(endDate)) return false;
      return true;
    });
  }, [bookings, startDate, endDate]);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const appointmentsToday = useMemo(
    () => filteredBookings.filter((b) => b.appointment_date === todayIso),
    [filteredBookings, todayIso],
  );
  const completedToday = useMemo(
    () => appointmentsToday.filter((b) => b.booking_status?.toLowerCase() === "completed"),
    [appointmentsToday],
  );
  const pendingReschedules = useMemo(
    () => filteredBookings.filter((b) => b.booking_status === "Reschedule Requested").length,
    [filteredBookings],
  );

  const appointmentData = useMemo(() => {
    const byMonth: Record<string, { appointments: number; completed: number }> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      byMonth[key] = { appointments: 0, completed: 0 };
    }
    filteredBookings.forEach((b) => {
      const key = b.appointment_date ? b.appointment_date.slice(0, 7) : "";
      if (byMonth[key]) {
        byMonth[key].appointments += 1;
        if (b.booking_status?.toLowerCase() === "completed") byMonth[key].completed += 1;
      }
    });
    return Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => ({
        month: MONTH_NAMES[parseInt(k.slice(5, 7), 10) - 1],
        appointments: v.appointments,
        completed: v.completed,
      }));
  }, [filteredBookings]);

  const serviceData = useMemo(() => {
    const byService: Record<string, number> = {};
    filteredBookings.forEach((b) => {
      const name = b.service_name || "Other";
      byService[name] = (byService[name] || 0) + 1;
    });
    const total = Object.values(byService).reduce((a, b) => a + b, 0) || 1;
    const items = Object.entries(byService)
      .map(([name, count]) => ({ name, value: Math.round((count / total) * 100) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
    return items.length > 0 ? items : [{ name: "No bookings", value: 100 }];
  }, [filteredBookings]);

  const weeklyData = useMemo(() => {
    const byDay: Record<string, number> = {};
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      byDay[d.toISOString().slice(0, 10)] = 0;
    }
    filteredBookings.forEach((b) => {
      const key = b.appointment_date;
      if (byDay[key] !== undefined) byDay[key]++;
    });
    return Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date]) => ({
        day: DAY_NAMES[new Date(date).getDay()],
        v: byDay[date],
      }));
  }, [filteredBookings]);

  const activityEvents = useMemo((): ActivityEvent[] => {
    const events: ActivityEvent[] = [];

    for (const b of filteredBookings) {
      const ref = b.booking_reference || `BK${String(b.id).padStart(6, "0")}`;
      const status = b.booking_status?.toLowerCase() || "scheduled";

      // Booking created event
      events.push({
        key: `created-${b.id}`,
        type: "created",
        bookingId: b.id,
        customerId: b.customer_id,
        customerName: b.customer_name || "Unknown",
        bookingRef: ref,
        detail: `${b.service_name || "Appointment"} with ${b.doctor_name || "Doctor"}`,
        rawTime: b.created_at,
        status: "Booking Created",
      });

      // Reschedule log events
      if (b.reschedule_logs && b.reschedule_logs.length > 0) {
        for (const log of b.reschedule_logs) {
          const from = log.old_date
            ? new Date(log.old_date).toLocaleDateString("en-US", { day: "2-digit", month: "short" })
            : "—";
          const to = log.new_date
            ? new Date(log.new_date).toLocaleDateString("en-US", { day: "2-digit", month: "short" })
            : "—";
          events.push({
            key: `reschedule-${log.id}`,
            type: "rescheduled",
            bookingId: b.id,
            customerId: b.customer_id,
            customerName: b.customer_name || "Unknown",
            bookingRef: ref,
            detail: `Rescheduled from ${from} → ${to}${log.reason ? ` · ${log.reason}` : ""}`,
            rawTime: log.created_at,
            status: "Rescheduled",
          });
        }
      }

      // Status-based terminal event
      if (status === "completed") {
        events.push({
          key: `completed-${b.id}`,
          type: "completed",
          bookingId: b.id,
          customerId: b.customer_id,
          customerName: b.customer_name || "Unknown",
          bookingRef: ref,
          detail: `${b.service_name || "Appointment"} with ${b.doctor_name || "Doctor"} completed`,
          rawTime: b.appointment_date,
          status: "Completed",
        });
      } else if (status === "cancelled") {
        events.push({
          key: `cancelled-${b.id}`,
          type: "cancelled",
          bookingId: b.id,
          customerId: b.customer_id,
          customerName: b.customer_name || "Unknown",
          bookingRef: ref,
          detail: `${b.service_name || "Appointment"} with ${b.doctor_name || "Doctor"} cancelled`,
          rawTime: b.appointment_date,
          status: "Cancelled",
        });
      }
    }

    return events.sort(
      (a, b) => new Date(b.rawTime).getTime() - new Date(a.rawTime).getTime()
    );
  }, [filteredBookings]);

  const metrics = useMemo(
    () => [
      {
        title: "Total Patients",
        value: String(customers.length),
        icon: Users,
        path: "/admin/customers",
        trend: "",
        trendLabel: "",
        up: null as boolean | null,
      },
      {
        title: "Total Doctors",
        value: String(doctors.length),
        icon: Stethoscope,
        path: "/admin/doctors",
        trend: "",
        trendLabel: "",
        up: null as boolean | null,
      },
      {
        title: "Appointments Today",
        value: String(appointmentsToday.length),
        icon: CalendarCheck,
        path: `/admin/bookings?from=${todayIso}&to=${todayIso}`,
        trend: `${appointmentsToday.length - completedToday.length} remaining`,
        trendLabel: "to go",
        up: null as boolean | null,
      },
      {
        title: "Pending Reschedules",
        value: String(pendingReschedules),
        icon: ClockAlert,
        path: "/admin/bookings?status=Reschedule+Requested",
        trend: pendingReschedules > 0 ? "Needs attention" : "None",
        trendLabel: "",
        up: false,
        destructive: pendingReschedules > 0,
      },
    ],
    [customers.length, doctors.length, appointmentsToday.length, completedToday.length, pendingReschedules],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (!loading && bookings.length === 0 && customers.length === 0 && doctors.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-muted-foreground">
        <CalendarCheck className="h-12 w-12 opacity-30" />
        <p className="text-base font-medium">No dashboard data available</p>
        <p className="text-sm">No bookings, patients, or doctors found.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          Dashboard
        </h2>
        <p className="text-muted-foreground mt-2">
          Overview of your hospital management operations.
        </p>
        {(startDate || endDate) && (
          <p className="text-sm text-primary mt-1">
            Showing data from:{" "}
            {startDate
              ? new Date(startDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
              : "—"}{" "}
            →{" "}
            {endDate
              ? new Date(endDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
              : "—"}
          </p>
        )}
      </div>

      {/* Date Range Filter */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-muted/40 rounded-lg border border-border">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-text-secondary">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-border rounded-md px-3 py-2 text-sm bg-background text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-text-secondary">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-border rounded-md px-3 py-2 text-sm bg-background text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <button
          onClick={applyDateFilter}
          className="bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          Apply
        </button>
        <button
          onClick={resetFilter}
          className="bg-gray-200 text-text-primary px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300 transition-colors"
        >
          Reset
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <Card
            key={metric.title}
            onClick={() => router.push(metric.path)}
            className={`shadow-sm cursor-pointer hover:shadow-md transition-shadow ${metric.destructive ? "border-danger/30" : "border-border"}`}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-text-secondary">
                {metric.title}
              </CardTitle>
              <div
                className={`h-8 w-8 rounded-lg flex items-center justify-center ${metric.destructive ? "bg-danger/10" : "bg-primary/10"}`}
              >
                <metric.icon
                  className={`h-4 w-4 ${metric.destructive ? "text-danger" : "text-primary"}`}
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-text-primary">
                {metric.value}
              </div>
              <p
                className={`text-xs mt-1 flex items-center gap-1 ${metric.destructive ? "text-danger font-medium" : "text-muted-foreground"}`}
              >
                {metric.up === true && (
                  <ArrowUpRight className="h-3 w-3 text-success" />
                )}
                {metric.up === false && !metric.destructive && (
                  <ArrowDownRight className="h-3 w-3 text-danger" />
                )}
                {metric.trend}
                {metric.trendLabel && (
                  <span className="opacity-70">{metric.trendLabel}</span>
                )}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-7">
        {/* Area Chart */}
        <Card className="lg:col-span-4 shadow-sm border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Appointments Overview</CardTitle>
            <CardDescription>
              Monthly booked vs. completed appointments (Sep – Mar)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart
                data={appointmentData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorBooked" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2CBFAE" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2CBFAE" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient
                    id="colorCompleted"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#5AA9E6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#5AA9E6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8E7"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: "#8A9A98" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#8A9A98" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: "#E2E8E7",
                    backgroundColor: "#FFFFFF",
                    fontSize: 13,
                  }}
                  cursor={{ stroke: "#E2E8E7", strokeWidth: 1 }}
                />
                <Area
                  type="monotone"
                  dataKey="appointments"
                  name="Booked"
                  stroke="#2CBFAE"
                  strokeWidth={2}
                  fill="url(#colorBooked)"
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#5AA9E6"
                  strokeWidth={2}
                  fill="url(#colorCompleted)"
                  dot={false}
                  strokeDasharray="4 2"
                />
              </AreaChart>
            </ResponsiveContainer>
            <div className="flex items-center gap-6 mt-2 pl-2">
              <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                <span className="h-2.5 w-2.5 rounded-full bg-primary inline-block"></span>
                Booked
              </span>
              <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                <span className="h-2.5 w-2.5 rounded-full bg-info inline-block"></span>
                Completed
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Pie + Small bar */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <Card className="shadow-sm border-border flex-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Services Breakdown</CardTitle>
              <CardDescription>
                Appointments by service category
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-center gap-6 pt-0">
              <PieChart width={130} height={130}>
                <Pie
                  data={serviceData}
                  cx={60}
                  cy={60}
                  innerRadius={38}
                  outerRadius={60}
                  dataKey="value"
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {serviceData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
              </PieChart>
              <div className="flex flex-col gap-2">
                {serviceData.map((entry, index) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full inline-block shrink-0"
                      style={{ backgroundColor: COLORS[index] }}
                    ></span>
                    <span className="text-xs text-text-secondary">
                      {entry.name}
                    </span>
                    <span className="text-xs font-semibold text-text-primary ml-auto">
                      {entry.value}%
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-border flex-1">
            <CardHeader className="pb-1">
              <CardTitle className="text-base">Weekly Appointments</CardTitle>
              <CardDescription>Last 7 days at a glance</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <ResponsiveContainer width="100%" height={110}>
                <BarChart
                  data={weeklyData}
                  margin={{ top: 0, right: 0, left: -30, bottom: 0 }}
                  barSize={10}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8E7"
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: "#8A9A98" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#8A9A98" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      borderColor: "#E2E8E7",
                      fontSize: 12,
                    }}
                    cursor={{ fill: "#E6F7F4" }}
                  />
                  <Bar
                    dataKey="v"
                    name="Appts"
                    fill="#2CBFAE"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Activity Feed */}
      <Card className="shadow-sm border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Activity History</CardTitle>
          <CardDescription>
            All booking and reschedule events across the portal
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activityEvents.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm">
              No activity yet
            </div>
          ) : (
            <div className="relative">
              {/* vertical line */}
              <div className="absolute left-[17px] top-2 bottom-2 w-px bg-border" />

              <div className="space-y-1">
                {activityEvents.slice(0, activityVisible).map((event) => {
                  const Icon = EVENT_ICON[event.type];
                  return (
                    <div
                      key={event.key}
                      onClick={() => {
                        if (!event.customerId) return;
                        router.push(`/admin/customers/${event.customerId}`);
                      }}
                      className="flex items-start gap-4 py-2.5 relative cursor-pointer hover:bg-muted/50 transition rounded-md px-1"
                    >
                      {/* dot */}
                      <div
                        className={`w-[22px] h-[22px] rounded-full flex-shrink-0 flex items-center justify-center z-10 ${EVENT_DOT[event.type]}`}
                      >
                        <Icon className="h-3 w-3 text-white" />
                      </div>

                      <div className="flex-1 min-w-0 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Avatar className="h-6 w-6 border border-border shrink-0">
                              <AvatarFallback className="bg-muted text-text-secondary text-[10px] font-semibold">
                                {activityInitials(event.customerName)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium text-text-primary">
                              {event.customerName}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono">
                              #{event.bookingRef}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate pl-8">
                            {event.detail}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Badge
                            className={`text-[10px] px-2 py-0.5 rounded-full shadow-none font-medium ${activityStatusColor(event.status)}`}
                          >
                            {event.status}
                          </Badge>
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {formatActivityDate(event.rawTime)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {activityVisible < activityEvents.length && (
                <div className="mt-4 text-center">
                  <button
                    onClick={() => setActivityVisible((v) => v + 20)}
                    className="text-sm text-primary hover:underline"
                  >
                    Load more ({activityEvents.length - activityVisible} remaining)
                  </button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
