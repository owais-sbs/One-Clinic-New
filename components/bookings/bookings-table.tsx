"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useNotification } from "@/lib/notification-context";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  Video,
  FileUp,
  History,
  Eye,
  CalendarClock,
  X,
  UserX,
  AlertTriangle,
  Ban,
  MoreVertical,
  SendHorizontal,
  CreditCard,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { EditPaymentModal } from "@/components/admin/edit-payment-modal";
import { DoctorRescheduleDialog } from "@/components/doctor/reschedule-dialog";
import { RescheduleDialog } from "@/components/admin/reschedule-dialog";
import { formatDateTimeLabel, formatDisplayTime } from "@/lib/booking-reschedule";
import { DEFAULT_LIST_PAGE_SIZE } from "@/lib/list-pagination";
import { ListPagination } from "@/components/ui/list-pagination";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SharedBookingsTableMode = "doctor" | "admin";

type NoShowRow = {
  id: number;
  booking_reference: string;
  customer_id: number;
  doctor_id: number;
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

type BookingRow = {
  id: number;
  booking_reference: string | null;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  customer_mobile: string;
  doctor_id: number;
  doctor_name: string;
  service_id: number;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  appointment_end_time: string | null;
  booking_status: string | null;
  payment_status: string | null;
  amount: number | null;
  currency: string | null;
  notes: string | null;
  reschedule_request?: {
    requested_at?: string;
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
  meeting_link?: string | null;
  zoom_link?: string | null;
};

interface SharedBookingsTableProps {
  mode: SharedBookingsTableMode;
  initialDateFrom?: string;
  initialDateTo?: string;
  initialStatusFilter?: string;
}

export function SharedBookingsTable({ mode, initialDateFrom = "", initialDateTo = "", initialStatusFilter = "" }: SharedBookingsTableProps) {
  const { getDoctorId } = useAuth();
  const { warning, error: notifyError, success: notifySuccess } = useNotification();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "no-shows">("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [noShowRows, setNoShowRows] = useState<NoShowRow[]>([]);
  const [noShowsLoading, setNoShowsLoading] = useState(false);
  const [noShowsError, setNoShowsError] = useState<string | null>(null);
  const [bookingIdsWithPrescription, setBookingIdsWithPrescription] = useState<Set<number>>(new Set());
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingRow | null>(null);
  const [dateFrom, setDateFrom] = useState(initialDateFrom);
  const [dateTo, setDateTo] = useState(initialDateTo);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter || "all");
  const [listVersion, setListVersion] = useState(0);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [resendingId, setResendingId] = useState<number | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<{ id: number; ref: string } | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [editPaymentTarget, setEditPaymentTarget] = useState<BookingRow | null>(null);

  const todayStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, dateFrom, dateTo, statusFilter]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("page_size", String(DEFAULT_LIST_PAGE_SIZE));

        let doctorIdForMode: number | null = null;
        if (mode === "doctor") {
          const id = getDoctorId();

          if (!id) {
            if (!cancelled) {
              setRows([]);
              setTotal(0);
              setError("No doctor is associated with this account.");
            }
            setIsLoading(false);
            return;
          }

          doctorIdForMode = id;
          params.set("doctor_id", String(id));
        }

        if (debouncedSearch) params.set("q", debouncedSearch);
        if (dateFrom) params.set("date_from", dateFrom);
        if (dateTo) params.set("date_to", dateTo);
        if (statusFilter !== "all") params.set("status", statusFilter);
        params.set("order_by", "created_at");

        const response = await fetch(`/api/booking/getall?${params.toString()}`);
        const result = await response.json();

        if (!result?.success) {
          if (!cancelled) {
            setError(result?.error || "Failed to load bookings. Please try again.");
          }
          return;
        }

        if (!cancelled) {
          const bookings = result.data as BookingRow[];
          setRows(bookings);
          setTotal(typeof result.total === "number" ? result.total : bookings.length);
        }

        if (mode === "doctor" && doctorIdForMode) {
          try {
            const rxRes = await fetch(`/api/prescription/getall?doctor_id=${doctorIdForMode}`);
            const rxJson = await rxRes.json();
            if (!cancelled && rxRes.ok && rxJson.success && Array.isArray(rxJson.data)) {
              const setIds = new Set<number>();
              rxJson.data.forEach((p: { booking_id?: number }) => {
                if (typeof p.booking_id === "number") {
                  setIds.add(p.booking_id);
                }
              });
              setBookingIdsWithPrescription(setIds);
            }
          } catch (rxErr) {
            console.error("Failed to load prescriptions for doctor:", rxErr);
          }
        }
      } catch (err) {
        console.error("Error loading bookings:", err);
        if (!cancelled) setError("Failed to load bookings. Please try again.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, dateFrom, dateTo, statusFilter, mode, getDoctorId, listVersion]);

  const fetchNoShows = async () => {
    setNoShowsLoading(true);
    setNoShowsError(null);
    try {
      const params = new URLSearchParams();
      if (mode === "doctor") {
        const id = getDoctorId();
        if (id) params.set("doctor_id", String(id));
      }
      const query = params.toString();
      const res = await fetch(`/api/zoom/no-shows${query ? `?${query}` : ""}`);
      const result = await res.json();
      if (!result?.success) {
        setNoShowsError(result?.error || "Failed to load no-show data.");
        return;
      }
      setNoShowRows(result.data as NoShowRow[]);
    } catch {
      setNoShowsError("Failed to load no-show data.");
    } finally {
      setNoShowsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "no-shows" && noShowRows.length === 0 && !noShowsLoading) {
      fetchNoShows();
    }
  }, [activeTab]);

  const getStatusVariant = (status: string | null | undefined) => {
    const value = status?.toLowerCase();
    switch (value) {
      case "waiting":
      case "pending":
        return "bg-warning/20 text-warning hover:bg-warning/20";
      case "confirmed":
      case "scheduled":
        return "bg-info/20 text-info hover:bg-info/20";
      case "reschedule requested":
        return "bg-warning/20 text-warning hover:bg-warning/20";
      case "rescheduled":
        return "bg-primary/10 text-primary hover:bg-primary/10";
      case "completed":
        return "bg-green-100 text-green-700 hover:bg-green-100";
      case "cancelled":
        return "bg-danger/20 text-danger hover:bg-danger/20";
      default:
        return "bg-muted text-text-secondary hover:bg-muted";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  const getStatusLabel = (status: string | null | undefined) => {
    if (!status) return "N/A";
    if (status.toLowerCase() === "reschedule requested") {
      return "Reschedule Requested";
    }
    return status;
  };

  const canAdminCancel = (status: string | null | undefined) => {
    const s = status?.toLowerCase() ?? "";
    if (!s) return true;
    if (s === "cancelled") return false;
    if (s === "completed") return false;
    return true;
  };

  const handleAdminCancel = (bookingId: number, refLabel: string) => {
    setCancelTarget({ id: bookingId, ref: refLabel });
    setCancelReason("");
    setCancelDialogOpen(true);
  };

  const confirmAdminCancel = async () => {
    if (!cancelTarget) return;
    setCancellingId(cancelTarget.id);
    setCancelDialogOpen(false);
    try {
      const res = await fetch("/api/booking/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ booking_id: cancelTarget.id, reason: cancelReason }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        notifyError(json.error || "Failed to cancel appointment.");
        return;
      }
      setListVersion((v) => v + 1);
    } catch {
      notifyError("Failed to cancel appointment. Please try again.");
    } finally {
      setCancellingId(null);
      setCancelTarget(null);
    }
  };
 
  const handleResendConfirmation = async (bookingId: number) => {
    try {
      setResendingId(bookingId);
      const res = await fetch(`/api/booking/${bookingId}/resend`, { method: "POST" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        notifyError(data.error || "Failed to resend booking confirmation.");
        return;
      }

      notifySuccess(
        `Confirmation resent successfully! ${data.whatsappSent ? "WhatsApp sent. " : ""}${data.emailSent ? "Email sent. " : ""}`
      );
      setListVersion((v) => v + 1);
    } catch (err) {
      console.error("Error resending confirmation:", err);
      notifyError("Failed to resend booking confirmation.");
    } finally {
      setResendingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <Input
            placeholder={
              mode === "doctor"
                ? "Search patients, ID, service..."
                : "Search bookings, patients, doctors..."
            }
            className="pl-9 border-border bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={dateFrom === todayStr && dateTo === todayStr ? "default" : "outline"}
            size="sm"
            onClick={() => { setDateFrom(todayStr); setDateTo(todayStr); }}
            className="h-9 text-sm"
          >
            Today
          </Button>
          <div className="flex items-center gap-1.5">
            <label className="text-sm text-muted-foreground whitespace-nowrap">From</label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-white w-36 text-sm h-9"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-sm text-muted-foreground whitespace-nowrap">To</label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-white w-36 text-sm h-9"
            />
          </div>
          {(dateFrom || dateTo) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setDateFrom(""); setDateTo(""); }}
              className="h-9 px-2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Status</span>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[min(100vw-2rem,220px)] h-9 bg-white">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Confirmed">Confirmed</SelectItem>
                <SelectItem value="Scheduled">Scheduled</SelectItem>
                <SelectItem value="Waiting">Waiting</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Reschedule Requested">Reschedule Requested</SelectItem>
                <SelectItem value="Rescheduled">Rescheduled</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {mode === "admin" && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-white p-1">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === "all"
                  ? "bg-primary text-white"
                  : "text-text-secondary hover:bg-muted"
              }`}
            >
              All Bookings
            </button>
            <button
              onClick={() => setActiveTab("no-shows")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === "no-shows"
                  ? "bg-danger text-white"
                  : "text-text-secondary hover:bg-muted"
              }`}
            >
              <UserX className="h-3.5 w-3.5" />
              No-Shows
            </button>
          </div>
        )}
      </div>

      {activeTab === "no-shows" ? (
        <NoShowsActivityLog
          rows={noShowRows}
          isLoading={noShowsLoading}
          error={noShowsError}
          onRefresh={fetchNoShows}
        />
      ) : (
      <>
      <div className="rounded-lg border border-border bg-white shadow-sm overflow-x-auto">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground text-sm">
            Loading bookings...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-danger text-sm">
            {error}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground text-sm">
            No bookings found.
          </div>
        ) : (

          <Table className="min-w-[1100px]">
            <TableHeader className="bg-muted">
              <TableRow className="border-border hover:bg-muted">
                <TableHead className="w-[110px] font-semibold text-text-secondary">
                  Booking
                </TableHead>
                <TableHead className="w-[110px] font-semibold text-text-secondary text-left">
                  Patient ID
                </TableHead>
                <TableHead className="font-semibold text-text-secondary text-left">
                  Patient
                </TableHead>
                {mode === "admin" && (
                  <>
                    <TableHead className="w-[110px] font-semibold text-text-secondary text-left">
                      Doctor ID
                    </TableHead>
                    <TableHead className="font-semibold text-text-secondary text-left">
                      Doctor
                    </TableHead>
                  </>
                )}
                <TableHead className="font-semibold text-text-secondary">
                  Service
                </TableHead>
                <TableHead className="font-semibold text-text-secondary">
                  Date &amp; Time
                </TableHead>
                <TableHead className="font-semibold text-text-secondary">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-text-secondary">
                  Amount
                </TableHead>
                <TableHead className="font-semibold text-text-secondary">
                  Meeting
                </TableHead>
                <TableHead className="text-right font-semibold text-text-secondary">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const meetingUrl = (
                  row.meeting_link ||
                  row.zoom_link ||
                  ""
                ).trim();
                const statusLower = row.booking_status?.toLowerCase() ?? "";
                const canJoin =
                  meetingUrl.length > 0 &&
                  statusLower !== "completed" &&
                  statusLower !== "cancelled";
                const hasPrescription =
                  mode === "doctor" &&
                  bookingIdsWithPrescription.has(row.id);

                const hasPendingRequest =
                  row.booking_status?.toLowerCase() === "reschedule requested" &&
                  !!row.reschedule_request;
                const isRescheduled =
                  row.booking_status?.toLowerCase() === "rescheduled" &&
                  !!row.last_reschedule;

                return (
                  <TableRow
                    key={row.id}
                    className={`border-border/50 ${
                      hasPendingRequest
                        ? "bg-warning/5"
                        : isRescheduled
                          ? "bg-primary/5"
                          : ""
                    }`}
                  >
                    <TableCell className="font-medium text-text-secondary">
                      {row.booking_reference || `BK${String(row.id).padStart(6, "0")}`}
                    </TableCell>
                    <TableCell className="text-sm font-semibold text-teal-600 text-left">
                      {row.customer_id}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 border border-border/50 bg-muted text-xs text-primary font-medium">
                          <AvatarFallback className="bg-primary/5">
                            {getInitials(row.customer_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col text-left">
                          <span className="font-medium text-text-primary">
                            {row.customer_name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {row.customer_email}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    {mode === "admin" && (
                      <>
                        <TableCell className="text-sm font-semibold text-teal-600 text-left">
                          {row.doctor_id}
                        </TableCell>
                        <TableCell className="text-text-secondary text-left">
                          {row.doctor_name}
                        </TableCell>
                      </>
                    )}
                    <TableCell className="text-text-secondary">
                      {row.service_name}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-text-primary">
                          {row.appointment_date}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDisplayTime(row.appointment_time) || row.appointment_time}
                        </span>
                        {hasPendingRequest && (
                          <div className="mt-2 rounded-md border border-warning/20 bg-warning/10 px-2 py-1.5 text-[11px] leading-4 text-warning">
                            Requested:{" "}
                            {formatDateTimeLabel(
                              row.reschedule_request?.requested_date,
                              row.reschedule_request?.requested_time,
                            )}
                          </div>
                        )}
                        {isRescheduled && (
                          <div className="mt-2 rounded-md border border-primary/20 bg-primary/10 px-2 py-1.5 text-[11px] leading-4 text-primary">
                            Previous:{" "}
                            {formatDateTimeLabel(
                              row.last_reschedule?.previous_date,
                              row.last_reschedule?.previous_time,
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-2">
                        <Badge
                          className={`${getStatusVariant(
                            row.booking_status,
                          )} shadow-none font-medium`}
                        >
                          {getStatusLabel(row.booking_status)}
                        </Badge>
                        {hasPendingRequest && (
                          <p className="text-[11px] leading-4 text-muted-foreground">
                            Current:{" "}
                            {formatDateTimeLabel(
                              row.reschedule_request?.current_date || row.appointment_date,
                              row.reschedule_request?.current_time || row.appointment_time,
                            )}
                          </p>
                        )}
                        {isRescheduled && (
                          <p className="text-[11px] leading-4 text-muted-foreground">
                            Current:{" "}
                            {formatDateTimeLabel(
                              row.appointment_date,
                              row.appointment_time,
                            )}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        {row.amount != null ? (
                          <span className="font-semibold text-text-primary text-sm">
                            {row.currency === 'USD' ? 'USD' : '₹'}{' '}
                            {Number(row.amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            {row.payment_status === 'Free' ? (
                              <Badge className="bg-green-100 text-green-700 shadow-none font-medium">Free</Badge>
                            ) : row.payment_status === 'Pending' ? (
                              <Badge className="bg-warning/20 text-warning shadow-none font-medium">Pending</Badge>
                            ) : (
                              '—'
                            )}
                          </span>
                        )}
                        {row.payment_status && row.amount != null && (
                          <span className="text-[11px] text-muted-foreground">{row.payment_status}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {canJoin && meetingUrl ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 text-primary border-primary/20 hover:bg-primary/5"
                          asChild
                        >
                          <a
                            href={meetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Video className="h-3.5 w-3.5" />
                            Join
                          </a>
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 opacity-50 cursor-not-allowed"
                          disabled
                          title={
                            !meetingUrl
                              ? "No meeting link for this booking yet"
                              : undefined
                          }
                        >
                          <Video className="h-3.5 w-3.5" />
                          Join
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-text-muted"
                          >
                            <span className="sr-only">Open actions</span>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[220px]">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />

                          {mode === "doctor" ? (
                            <>
                              <DropdownMenuItem className="cursor-pointer gap-2" asChild>
                                <Link href={`/doctor/patients/${row.customer_id}`}>
                                  <History className="h-4 w-4 text-text-muted" />
                                  History
                                </Link>
                              </DropdownMenuItem>
                              {!hasPrescription && (
                                <DropdownMenuItem className="cursor-pointer gap-2" asChild>
                                  <Link
                                    href={`/doctor/prescriptions?bookingId=${row.id}&customerId=${row.customer_id}`}
                                  >
                                    <FileUp className="h-4 w-4 text-text-muted" />
                                    Upload Rx
                                  </Link>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="cursor-pointer gap-2"
                                onClick={() => setRescheduleTarget(row)}
                              >
                                <CalendarClock className="h-4 w-4 text-text-muted" />
                                Reschedule
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer gap-2"
                                disabled={resendingId === row.id}
                                onClick={() => handleResendConfirmation(row.id)}
                              >
                                <SendHorizontal className="h-4 w-4 text-text-muted" />
                                {resendingId === row.id ? "Resending..." : "Resend Confirmation"}
                              </DropdownMenuItem>
                            </>
                          ) : (
                            <>
                              <DropdownMenuItem className="cursor-pointer gap-2" asChild>
                                <Link href={`/admin/customers/${row.customer_id}`}>
                                  <Eye className="h-4 w-4 text-text-muted" />
                                  View Patient Details
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer gap-2"
                                onClick={() => setRescheduleTarget(row)}
                              >
                                <CalendarClock className="h-4 w-4 text-text-muted" />
                                Reschedule Appointment
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer gap-2"
                                disabled={resendingId === row.id}
                                onClick={() => handleResendConfirmation(row.id)}
                              >
                                <SendHorizontal className="h-4 w-4 text-text-muted" />
                                {resendingId === row.id ? "Resending..." : "Resend Confirmation"}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer gap-2"
                                onClick={() => setEditPaymentTarget(row)}
                              >
                                <CreditCard className="h-4 w-4 text-text-muted" />
                                Edit Payment
                              </DropdownMenuItem>
                              {canAdminCancel(row.booking_status) && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                                    disabled={cancellingId === row.id}
                                    onClick={() => {
                                      if (cancellingId === row.id) return;
                                      handleAdminCancel(
                                        row.id,
                                        row.booking_reference ||
                                          `BK${String(row.id).padStart(6, "0")}`,
                                      );
                                    }}
                                  >
                                    <Ban className="h-4 w-4" />
                                    {cancellingId === row.id
                                      ? "Cancelling..."
                                      : "Cancel Appointment"}
                                  </DropdownMenuItem>
                                </>
                              )}
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
      {!isLoading && !error && (
        <ListPagination
          page={page}
          pageSize={DEFAULT_LIST_PAGE_SIZE}
          total={total}
          onPageChange={setPage}
        />
      )}
      </>
      )}

      {rescheduleTarget && mode === "doctor" && (
        <DoctorRescheduleDialog
          open={!!rescheduleTarget}
          onOpenChange={(open) => {
            if (!open) setRescheduleTarget(null);
          }}
          appointment={{
            id:
              rescheduleTarget.booking_reference ||
              `BK${String(rescheduleTarget.id).padStart(6, "0")}`,
            bookingId: rescheduleTarget.id,
            patientName: rescheduleTarget.customer_name,
            service: rescheduleTarget.service_name,
            date: rescheduleTarget.appointment_date,
            time: rescheduleTarget.appointment_time,
            status: rescheduleTarget.booking_status || "Scheduled",
          }}
          onSuccess={() => {
            setRescheduleTarget(null);
            setListVersion((v) => v + 1);
          }}
        />
      )}

      {rescheduleTarget && mode === "admin" && (
        <RescheduleDialog
          open={!!rescheduleTarget}
          onOpenChange={(open) => {
            if (!open) setRescheduleTarget(null);
          }}
          appointment={{
            id:
              rescheduleTarget.booking_reference ||
              `BK${String(rescheduleTarget.id).padStart(6, "0")}`,
            bookingId: rescheduleTarget.id,
            patientName: rescheduleTarget.customer_name,
            doctorName: rescheduleTarget.doctor_name,
            doctorId: rescheduleTarget.doctor_id,
            date: rescheduleTarget.appointment_date,
            time: rescheduleTarget.appointment_time,
            requestedDate:
              rescheduleTarget.reschedule_request?.requested_date || undefined,
            requestedTime:
              rescheduleTarget.reschedule_request?.requested_time || undefined,
            currentDateRaw: rescheduleTarget.reschedule_request?.current_date,
            currentTimeRaw: rescheduleTarget.reschedule_request?.current_time,
            previousDate: rescheduleTarget.last_reschedule?.previous_date,
            previousTime: rescheduleTarget.last_reschedule?.previous_time,
          }}
          onSuccess={() => {
            setRescheduleTarget(null);
            setListVersion((v) => v + 1);
          }}
        />
      )}

      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Appointment</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">
              You are about to cancel appointment <span className="font-medium text-text-primary">{cancelTarget?.ref}</span>. This cannot be undone.
            </p>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-text-primary">Reason for cancellation</label>
              <Textarea
                placeholder="Enter reason for cancelling this appointment..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
              Keep Appointment
            </Button>
            <Button variant="destructive" onClick={confirmAdminCancel}>
              Cancel Appointment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EditPaymentModal
        open={!!editPaymentTarget}
        onOpenChange={(o) => !o && setEditPaymentTarget(null)}
        booking={editPaymentTarget}
        onSuccess={() => setListVersion((v) => v + 1)}
      />
    </div>
  );
}

function NoShowsActivityLog({
  rows,
  isLoading,
  error,
  onRefresh,
}: {
  rows: NoShowRow[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  const noShowLabel = (type: NoShowRow["no_show_type"]) => {
    if (type === "both") return { label: "Neither joined", cls: "bg-danger/20 text-danger" };
    if (type === "doctor") return { label: "Doctor didn't join", cls: "bg-warning/20 text-warning" };
    return { label: "Patient didn't join", cls: "bg-orange-100 text-orange-700" };
  };

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm overflow-x-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
        <div className="flex items-center gap-2 text-sm font-medium text-text-secondary">
          <AlertTriangle className="h-4 w-4 text-danger" />
          Zoom No-Show Activity Log
        </div>
        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={onRefresh} disabled={isLoading}>
          {isLoading ? "Checking..." : "Refresh"}
        </Button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-muted-foreground text-sm">
          Checking Zoom participant data...
        </div>
      ) : error ? (
        <div className="p-8 text-center text-danger text-sm">{error}</div>
      ) : rows.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground text-sm">
          No no-shows detected in past appointments.
        </div>
      ) : (
        <Table className="min-w-[1000px]">
          <TableHeader className="bg-muted">
            <TableRow className="border-border hover:bg-muted">
              <TableHead className="font-semibold text-text-secondary text-left">Booking</TableHead>
              <TableHead className="font-semibold text-text-secondary text-left">Patient ID</TableHead>
              <TableHead className="font-semibold text-text-secondary text-left">Patient</TableHead>
              <TableHead className="font-semibold text-text-secondary text-left">Doctor ID</TableHead>
              <TableHead className="font-semibold text-text-secondary text-left">Doctor</TableHead>
              <TableHead className="font-semibold text-text-secondary">Date &amp; Time</TableHead>
              <TableHead className="font-semibold text-text-secondary">No-Show</TableHead>
              <TableHead className="font-semibold text-text-secondary">Participants</TableHead>
              <TableHead className="text-right font-semibold text-text-secondary">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const { label, cls } = noShowLabel(row.no_show_type);
              return (
                <TableRow key={row.id} className="border-border/50 bg-danger/5">
                  <TableCell className="font-medium text-text-secondary">
                    {row.booking_reference}
                  </TableCell>
                  <TableCell className="text-sm font-semibold text-teal-600 text-left">
                    {row.customer_id}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col text-left">
                      <span className="font-medium text-text-primary">{row.patient_name}</span>
                      <span className="text-xs text-muted-foreground">{row.patient_email}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-semibold text-teal-600 text-left">
                    {row.doctor_id}
                  </TableCell>
                  <TableCell className="text-text-secondary text-left">{row.doctor_name}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-text-primary">{row.appointment_date}</span>
                      <span className="text-xs text-muted-foreground">{row.appointment_time}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${cls} shadow-none font-medium`}>
                      <UserX className="h-3 w-3 mr-1" />
                      {label}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-text-secondary text-sm">
                    {row.participants_count === 0 ? "0 joined" : `${row.participants_count} joined`}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-text-muted" asChild>
                      <Link href={`/admin/customers/${row.customer_id}`}>
                        <Eye className="h-3.5 w-3.5" />
                        View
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
  );
}
