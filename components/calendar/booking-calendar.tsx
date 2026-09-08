"use client";

import { useEffect, useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Video, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDisplayTime } from "@/lib/booking-reschedule";

type Booking = {
  id: number;
  booking_reference: string | null;
  customer_name: string;
  doctor_name: string;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  appointment_end_time: string | null;
  booking_status: string | null;
  meeting_link: string | null;
};

interface BookingCalendarProps {
  mode: "admin" | "doctor";
  doctorId?: number | null;
}

const STATUS_COLORS: Record<string, string> = {
  confirmed: "bg-info/20 text-info border-info/30",
  scheduled: "bg-info/20 text-info border-info/30",
  completed: "bg-green-100 text-green-700 border-green-200",
  cancelled: "bg-danger/20 text-danger border-danger/30",
  rescheduled: "bg-primary/10 text-primary border-primary/20",
  "reschedule requested": "bg-warning/20 text-warning border-warning/30",
  waiting: "bg-warning/20 text-warning border-warning/30",
  pending: "bg-warning/20 text-warning border-warning/30",
};

function statusColor(status: string | null) {
  return STATUS_COLORS[(status || "").toLowerCase()] ?? "bg-muted text-text-secondary border-border";
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function BookingCalendar({ mode, doctorId }: BookingCalendarProps) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(
    today.toISOString().split("T")[0]
  );
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("order_by", "appointment");
        if (mode === "doctor" && doctorId) {
          params.set("doctor_id", String(doctorId));
        }
        const q = params.toString();
        const res = await fetch(`/api/booking/getall${q ? `?${q}` : ""}`);
        const result = await res.json();
        if (result?.success) setBookings(result.data || []);
      } catch (e) {
        console.error("Failed to fetch bookings", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchBookings();
  }, [mode, doctorId]);

  // Group bookings by date
  const bookingsByDate = useMemo(() => {
    const map = new Map<string, Booking[]>();
    bookings.forEach((b) => {
      const d = b.appointment_date;
      if (!map.has(d)) map.set(d, []);
      map.get(d)!.push(b);
    });
    return map;
  }, [bookings]);

  // Calendar grid
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const pad = (n: number) => String(n).padStart(2, "0");
  const dateStr = (day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;
  const todayStr = today.toISOString().split("T")[0];

  const selectedBookings = (bookingsByDate.get(selectedDate) || [])
    .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Calendar grid */}
      <div className="flex-1 min-w-0">
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          {/* Month nav */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="font-semibold text-text-primary text-lg">
              {MONTHS[month]} {year}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-border">
            {DAYS.map((d) => (
              <div key={d} className="py-2 text-center text-xs font-semibold text-text-muted uppercase tracking-wide">
                {d}
              </div>
            ))}
          </div>

          {/* Date cells */}
          <div className="grid grid-cols-7">
            {cells.map((day, i) => {
              if (!day) return <div key={i} className="min-h-[80px] border-b border-r border-border/40 bg-muted/20" />;
              const ds = dateStr(day);
              const dayBookings = bookingsByDate.get(ds) || [];
              const isToday = ds === todayStr;
              const isSelected = ds === selectedDate;
              const isPast = ds < todayStr;

              return (
                <div
                  key={i}
                  onClick={() => setSelectedDate(ds)}
                  className={`min-h-[80px] border-b border-r border-border/40 p-1.5 cursor-pointer transition-colors
                    ${isSelected ? "bg-primary/10 border-primary/30" : "hover:bg-muted/40"}
                    ${isPast && !isSelected ? "bg-muted/10" : ""}
                  `}
                >
                  <div className={`w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium mb-1
                    ${isToday ? "bg-primary text-white" : isSelected ? "text-primary font-bold" : "text-text-primary"}
                    ${isPast && !isToday ? "text-text-muted" : ""}
                  `}>
                    {day}
                  </div>
                  <div className="space-y-0.5">
                    {dayBookings.slice(0, 2).map((b) => (
                      <div
                        key={b.id}
                        className={`text-[10px] leading-tight px-1 py-0.5 rounded truncate border ${statusColor(b.booking_status)}`}
                      >
                        {formatDisplayTime(b.appointment_time) || b.appointment_time}
                        {mode === "admin" ? ` · ${b.customer_name.split(" ")[0]}` : ` · ${b.service_name}`}
                      </div>
                    ))}
                    {dayBookings.length > 2 && (
                      <div className="text-[10px] text-text-muted px-1">
                        +{dayBookings.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Day detail panel */}
      <div className="w-full lg:w-80 shrink-0">
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/40">
            <p className="text-sm font-semibold text-text-primary">
              {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-US", {
                weekday: "long", month: "long", day: "numeric", year: "numeric",
              })}
            </p>
            <p className="text-xs text-text-muted mt-0.5">
              {selectedBookings.length} appointment{selectedBookings.length !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="overflow-y-auto max-h-[520px]">
            {isLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground">Loading...</div>
            ) : selectedBookings.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No appointments on this day.
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {selectedBookings.map((b) => (
                  <div key={b.id} className="p-4 hover:bg-muted/30 transition-colors">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-xs font-medium text-text-muted">
                        {b.booking_reference || `BK${String(b.id).padStart(6, "0")}`}
                      </span>
                      <Badge className={`${statusColor(b.booking_status)} shadow-none text-[10px] px-1.5 py-0`}>
                        {b.booking_status || "N/A"}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1.5 text-sm font-medium text-text-primary mb-1">
                      <User className="h-3.5 w-3.5 text-text-muted shrink-0" />
                      {b.customer_name}
                    </div>

                    {mode === "admin" && (
                      <p className="text-xs text-text-muted mb-1 pl-5">{b.doctor_name}</p>
                    )}

                    <p className="text-xs text-text-secondary pl-5 mb-2">{b.service_name}</p>

                    <div className="flex items-center gap-1.5 text-xs text-text-muted">
                      <Clock className="h-3 w-3 shrink-0" />
                      {formatDisplayTime(b.appointment_time) || b.appointment_time}
                      {b.appointment_end_time && (
                        <> — {formatDisplayTime(b.appointment_end_time) || b.appointment_end_time}</>
                      )}
                    </div>

                    {b.meeting_link && (
                      <a
                        href={b.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 flex items-center gap-1.5 text-xs text-primary hover:underline"
                      >
                        <Video className="h-3 w-3" />
                        Join Meeting
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
