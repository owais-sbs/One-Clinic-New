"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  CalendarPlus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ClipboardList,
  Video,
  VideoOff,
  Loader2,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────────

type RescheduleLog = {
  id: number;
  booking_id: number;
  old_date: string | null;
  old_time: string | null;
  new_date: string | null;
  new_time: string | null;
  changed_by: string | null;
  reason: string | null;
  created_at: string;
};

type BookingRow = {
  id: number;
  booking_reference: string | null;
  customer_id: number;
  customer_name: string;
  doctor_name: string;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  appointment_end_time: string | null;
  booking_status: string | null;
  meeting_link: string | null;
  created_at: string;
  reschedule_logs?: RescheduleLog[];
};

type Prescription = {
  id: number;
  booking_id: number;
  customer_id: number;
  created_at: string;
  bookings?: {
    booking_reference?: string | null;
    appointment_date?: string;
    doctors?: { doctor_name?: string } | null;
    customers?: { name?: string } | null;
  } | null;
};

type EventType =
  | "booking_created"
  | "rescheduled"
  | "meeting_started"
  | "meeting_ended"
  | "prescription_added"
  | "completed"
  | "cancelled";

type AuditRow = {
  key: string;
  eventType: EventType;
  bookingRef: string;
  patientName: string;
  doctorName: string;
  serviceName: string;
  detail: string;
  changedBy: string;
  timestamp: string; // ISO
};

// ── Config ─────────────────────────────────────────────────────────────────────

const EVENT_META: Record<
  EventType,
  { label: string; icon: React.ElementType; badge: string }
> = {
  booking_created: {
    label: "Booking Created",
    icon: CalendarPlus,
    badge: "bg-blue-100 text-blue-700",
  },
  rescheduled: {
    label: "Rescheduled",
    icon: RefreshCw,
    badge: "bg-yellow-100 text-yellow-700",
  },
  meeting_started: {
    label: "Meeting Started",
    icon: Video,
    badge: "bg-teal-100 text-teal-700",
  },
  meeting_ended: {
    label: "Meeting Ended",
    icon: VideoOff,
    badge: "bg-orange-100 text-orange-700",
  },
  prescription_added: {
    label: "Prescription Added",
    icon: ClipboardList,
    badge: "bg-purple-100 text-purple-700",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    badge: "bg-green-100 text-green-700",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    badge: "bg-red-100 text-red-700",
  },
};

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function fmtDateTime(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }) +
    ", " +
    d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  );
}

function buildAuditLog(
  bookings: BookingRow[],
  prescriptions: Prescription[]
): AuditRow[] {
  const rows: AuditRow[] = [];

  for (const b of bookings) {
    const ref =
      b.booking_reference || `BK${String(b.id).padStart(6, "0")}`;
    const status = b.booking_status?.toLowerCase() || "";

    // Booking created
    rows.push({
      key: `created-${b.id}`,
      eventType: "booking_created",
      bookingRef: ref,
      patientName: b.customer_name || "—",
      doctorName: b.doctor_name || "—",
      serviceName: b.service_name || "—",
      detail: `New booking for ${b.appointment_date}`,
      changedBy: "System",
      timestamp: b.created_at,
    });

    // Reschedule logs
    for (const log of b.reschedule_logs || []) {
      const from = log.old_date ? fmtDate(log.old_date) : "—";
      const to = log.new_date ? fmtDate(log.new_date) : "—";
      rows.push({
        key: `reschedule-${log.id}`,
        eventType: "rescheduled",
        bookingRef: ref,
        patientName: b.customer_name || "—",
        doctorName: b.doctor_name || "—",
        serviceName: b.service_name || "—",
        detail: `${from} → ${to}${log.reason ? ` · ${log.reason}` : ""}`,
        changedBy: log.changed_by || "System",
        timestamp: log.created_at,
      });
    }

    // Meeting started (appointment time, if has link or completed)
    if (status === "completed" || b.meeting_link) {
      rows.push({
        key: `meeting-started-${b.id}`,
        eventType: "meeting_started",
        bookingRef: ref,
        patientName: b.customer_name || "—",
        doctorName: b.doctor_name || "—",
        serviceName: b.service_name || "—",
        detail: `Meeting at ${b.appointment_time}`,
        changedBy: "System",
        timestamp: `${b.appointment_date}T${b.appointment_time}`,
      });
    }

    // Meeting ended
    if (status === "completed") {
      const endTime = b.appointment_end_time
        ? `${b.appointment_date}T${b.appointment_end_time}`
        : new Date(
            new Date(`${b.appointment_date}T${b.appointment_time}`).getTime() +
              30 * 60 * 1000
          ).toISOString();
      rows.push({
        key: `meeting-ended-${b.id}`,
        eventType: "meeting_ended",
        bookingRef: ref,
        patientName: b.customer_name || "—",
        doctorName: b.doctor_name || "—",
        serviceName: b.service_name || "—",
        detail: `Meeting ended`,
        changedBy: "System",
        timestamp: endTime,
      });

      rows.push({
        key: `completed-${b.id}`,
        eventType: "completed",
        bookingRef: ref,
        patientName: b.customer_name || "—",
        doctorName: b.doctor_name || "—",
        serviceName: b.service_name || "—",
        detail: `Appointment completed`,
        changedBy: "System",
        timestamp: b.appointment_date + "T23:59:00",
      });
    }

    if (status === "cancelled") {
      rows.push({
        key: `cancelled-${b.id}`,
        eventType: "cancelled",
        bookingRef: ref,
        patientName: b.customer_name || "—",
        doctorName: b.doctor_name || "—",
        serviceName: b.service_name || "—",
        detail: `Booking cancelled`,
        changedBy: "System",
        timestamp: b.appointment_date + "T00:00:00",
      });
    }
  }

  // Prescriptions
  for (const p of prescriptions) {
    const ref =
      p.bookings?.booking_reference ||
      `BK${String(p.booking_id).padStart(6, "0")}`;
    rows.push({
      key: `prescription-${p.id}`,
      eventType: "prescription_added",
      bookingRef: ref,
      patientName: p.bookings?.customers?.name || "—",
      doctorName: p.bookings?.doctors?.doctor_name || "—",
      serviceName: "—",
      detail: `Prescription issued`,
      changedBy: p.bookings?.doctors?.doctor_name || "Doctor",
      timestamp: p.created_at,
    });
  }

  return rows.sort(
    (a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

const PAGE_SIZE = 15;

export function LogTable({ viewMode = "list" }: { viewMode?: "card" | "list" }) {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<EventType | "all">("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [bRes, pRes] = await Promise.all([
          fetch("/api/booking/getall"),
          fetch("/api/prescription/getall"),
        ]);
        const bJson = await bRes.json();
        const pJson = await pRes.json();
        if (bJson.success) setBookings(bJson.data || []);
        if (pJson.success) setPrescriptions(pJson.data || []);
      } catch (e) {
        console.error("Audit log fetch error:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const allEvents = useMemo(
    () => buildAuditLog(bookings, prescriptions),
    [bookings, prescriptions]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return allEvents.filter((r) => {
      const matchSearch =
        !q ||
        r.bookingRef.toLowerCase().includes(q) ||
        r.patientName.toLowerCase().includes(q) ||
        r.doctorName.toLowerCase().includes(q);
      const matchType = filterType === "all" || r.eventType === filterType;
      return matchSearch && matchType;
    });
  }, [allEvents, search, filterType]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSearch = (v: string) => {
    setSearch(v);
    setPage(1);
  };
  const handleFilter = (t: EventType | "all") => {
    setFilterType(t);
    setPage(1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search booking, patient, doctor..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-8 bg-white h-9"
          />
        </div>

        {/* Event type filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {(["all", ...Object.keys(EVENT_META)] as (EventType | "all")[]).map(
            (t) => (
              <button
                key={t}
                onClick={() => handleFilter(t)}
                className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                  filterType === t
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-text-secondary border-border hover:border-primary/50"
                }`}
              >
                {t === "all" ? "All" : EVENT_META[t].label}
              </button>
            )
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow className="border-border hover:bg-muted">
              <TableHead className="font-semibold text-text-secondary w-36">Event</TableHead>
              <TableHead className="font-semibold text-text-secondary">Booking</TableHead>
              <TableHead className="font-semibold text-text-secondary">Patient</TableHead>
              <TableHead className="font-semibold text-text-secondary">Doctor</TableHead>
              <TableHead className="font-semibold text-text-secondary">Service</TableHead>
              <TableHead className="font-semibold text-text-secondary">Detail</TableHead>
              <TableHead className="font-semibold text-text-secondary">Changed By</TableHead>
              <TableHead className="font-semibold text-text-secondary text-right">Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-24 text-center text-muted-foreground"
                >
                  No audit events found.
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((row) => {
                const meta = EVENT_META[row.eventType];
                const Icon = meta.icon;
                return (
                  <TableRow key={row.key} className="border-border/50 hover:bg-muted/30">
                    <TableCell>
                      <Badge
                        className={`${meta.badge} shadow-none text-xs font-medium gap-1.5 whitespace-nowrap`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded text-text-secondary">
                        {row.bookingRef}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm font-medium text-text-primary">
                      {row.patientName}
                    </TableCell>
                    <TableCell className="text-sm text-text-secondary">
                      {row.doctorName}
                    </TableCell>
                    <TableCell className="text-sm text-text-secondary">
                      {row.serviceName}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                      {row.detail}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs bg-muted border border-border px-2 py-0.5 rounded text-text-secondary">
                        {row.changedBy}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground whitespace-nowrap">
                      {fmtDateTime(row.timestamp)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing{" "}
          <span className="font-medium">
            {filtered.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0}
          </span>{" "}
          –{" "}
          <span className="font-medium">
            {Math.min(page * PAGE_SIZE, filtered.length)}
          </span>{" "}
          of <span className="font-medium">{filtered.length}</span> events
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
