"use client";

import { useCallback, useEffect, useState } from "react";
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
import { Loader2, X, Pencil } from "lucide-react";
import { EditPaymentModal } from "@/components/admin/edit-payment-modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListPagination } from "@/components/ui/list-pagination";
import { DEFAULT_LIST_PAGE_SIZE } from "@/lib/list-pagination";

type Tab = "bookings" | "funnel";

type BookingRow = {
  id: number;
  booking_reference: string | null;
  customer_id: number;
  doctor_id: number;
  payment_status: string | null;
  amount: number | null;
  currency: string | null;
  appointment_date: string;
  appointment_time: string;
  customer_name: string;
  customer_email: string;
  customer_mobile: string;
  doctor_name: string;
  service_name: string;
  created_at: string;
};

type FunnelRow = {
  id: number;
  client_session_id: string;
  stage: string;
  email: string | null;
  phone: string | null;
  patient_name: string | null;
  doctor_name: string | null;
  service_name: string | null;
  appointment_date: string | null;
  appointment_time: string | null;
  razorpay_order_id: string | null;
  meta?: Record<string, unknown> | null;
  created_at: string;
};

const FUNNEL_PRESETS: { value: string; label: string }[] = [
  { value: "all", label: "All (latest per session)" },
  {
    value: "email_started_no_booking",
    label: "Email on file, stopped before order / booking",
  },
  {
    value: "checkout_not_completed",
    label: "Payment window closed or payment failed",
  },
  {
    value: "order_stuck_not_paid",
    label: "Order created or checkout opened (in progress / abandoned)",
  },
  {
    value: "left_without_confirm",
    label: "Left site / closed tab or Back to home (before confirm)",
  },
  {
    value: "flow_step_only",
    label: "Reached a booking step (no confirm yet)",
  },
];

const STAGE_OPTIONS: { value: string; label: string }[] = [
  { value: "__all__", label: "Any stage (use preset above)" },
  { value: "confirm_clicked", label: "Started checkout" },
  { value: "order_created", label: "Order created" },
  { value: "checkout_opened", label: "Payment window opened" },
  { value: "modal_dismissed", label: "Closed without paying" },
  { value: "payment_failed", label: "Payment failed" },
  { value: "booking_completed", label: "Completed & booked" },
];

const STAGE_LABELS: Record<string, string> = {
  flow_progress: "Reached a step",
  back_to_landing: "Back to home (no confirm)",
  page_exit_before_confirm: "Left page before confirm",
  confirm_clicked: "Started checkout",
  order_created: "Order created",
  checkout_opened: "Payment opened",
  modal_dismissed: "Closed without paying",
  payment_failed: "Payment failed",
  booking_completed: "Completed",
};

function paymentBadgeVariant(
  s: string | null,
): "default" | "secondary" | "outline" | "destructive" {
  const v = (s || "").toLowerCase();
  if (v === "paid") return "default";
  if (v === "free") return "secondary";
  if (v === "pending") return "outline";
  return "secondary";
}

function formatAmount(amount: number | null, currency: string | null): string {
  if (amount == null) return "—";
  if (currency === "USD") return `USD ${Number(amount).toFixed(2)}`;
  return `₹${Number(amount).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function PaymentsOverview() {
  const [tab, setTab] = useState<Tab>("bookings");
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [funnel, setFunnel] = useState<FunnelRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<string>("all");
  const [funnelPreset, setFunnelPreset] = useState("all");
  const [funnelStage, setFunnelStage] = useState("__all__");
  const [editPaymentTarget, setEditPaymentTarget] = useState<BookingRow | null>(null);
  const [listVersion, setListVersion] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [tab, debouncedQ, dateFrom, dateTo, paymentStatus, funnelPreset, funnelStage]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("tab", tab);
      params.set("page", String(page));
      params.set("page_size", String(DEFAULT_LIST_PAGE_SIZE));
      if (debouncedQ) params.set("q", debouncedQ);
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo) params.set("date_to", dateTo);
      if (tab === "bookings") {
        if (paymentStatus && paymentStatus !== "all") {
          params.set("payment_status", paymentStatus);
        }
      } else {
        if (funnelPreset && funnelPreset !== "all") {
          params.set("preset", funnelPreset);
        }
        if (funnelStage && funnelStage !== "__all__") {
          params.set("stage", funnelStage);
        }
      }

      const res = await fetch(`/api/payments/overview?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        if (tab === "bookings") {
          setBookings(json.data || []);
        } else {
          setFunnel(json.data || []);
        }
        setTotal(typeof json.total === "number" ? json.total : 0);
      } else {
        if (tab === "bookings") setBookings([]);
        else setFunnel([]);
        setTotal(0);
      }
    } catch {
      if (tab === "bookings") setBookings([]);
      else setFunnel([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [
    tab,
    page,
    debouncedQ,
    dateFrom,
    dateTo,
    paymentStatus,
    funnelPreset,
    funnelStage,
    listVersion,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <Button
          type="button"
          variant={tab === "bookings" ? "default" : "outline"}
          className={tab === "bookings" ? "bg-teal-600 hover:bg-teal-700" : ""}
          onClick={() => setTab("bookings")}
        >
          Booking payment status
        </Button>
        <Button
          type="button"
          variant={tab === "funnel" ? "default" : "outline"}
          className={tab === "funnel" ? "bg-teal-600 hover:bg-teal-700" : ""}
          onClick={() => setTab("funnel")}
        >
          Checkout funnel
        </Button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
        <div className="relative w-full max-w-sm">
          <Input
            placeholder={
              tab === "bookings"
                ? "Search booking ref, patient…"
                : "Search email, phone, name…"
            }
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm text-muted-foreground whitespace-nowrap">From</label>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="bg-white w-36 text-sm"
          />
          <label className="text-sm text-muted-foreground whitespace-nowrap">To</label>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="bg-white w-36 text-sm"
          />
          {(dateFrom || dateTo) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
            >
              <X className="h-4 w-4 mr-1" />
              Clear dates
            </Button>
          )}
        </div>

        {tab === "bookings" && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Payment</span>
            <Select value={paymentStatus} onValueChange={setPaymentStatus}>
              <SelectTrigger className="w-[160px] h-9 bg-white">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="Paid">Paid</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Free">Free</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {tab === "funnel" && (
          <>
            <div className="flex flex-col gap-1 min-w-[240px] flex-1 max-w-md">
              <span className="text-xs text-muted-foreground">Quick filters</span>
              <Select value={funnelPreset} onValueChange={setFunnelPreset}>
                <SelectTrigger className="bg-white h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FUNNEL_PRESETS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1 min-w-[200px]">
              <span className="text-xs text-muted-foreground">Exact stage (optional)</span>
              <Select value={funnelStage} onValueChange={setFunnelStage}>
                <SelectTrigger className="bg-white h-9">
                  <SelectValue placeholder="Any" />
                </SelectTrigger>
                <SelectContent>
                  {STAGE_OPTIONS.map((p) => (
                    <SelectItem key={p.value || "any"} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        {tab === "bookings"
          ? "Shows payment status and amount paid per booking."
          : "Latest step per browser session on the public appointment page. Use quick filters to find drop-offs (e.g. email captured but no booking, or checkout closed without paying)."}
      </p>

      {/* Revenue summary — bookings tab only */}
      {tab === "bookings" && !loading && bookings.length > 0 && (() => {
        const paid = bookings.filter(b => ["paid","cash","upi","neft"].includes((b.payment_status || "").toLowerCase()));
        const free = bookings.filter(b => (b.payment_status || "").toLowerCase() === "free");
        const pending = bookings.filter(b => (b.payment_status || "").toLowerCase() === "pending");
        const totalRevenue = paid.reduce((s, b) => s + (b.amount || 0), 0);
        const currency = paid.find(b => b.currency)?.currency || "INR";
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border bg-white p-4 shadow-sm">
              <p className="text-xs text-muted-foreground mb-1">Total Collected</p>
              <p className="text-xl font-bold text-green-700">{formatAmount(totalRevenue, currency)}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{paid.length} paid booking{paid.length !== 1 ? "s" : ""}</p>
            </div>
            <div className="rounded-xl border bg-white p-4 shadow-sm">
              <p className="text-xs text-muted-foreground mb-1">Free Consultations</p>
              <p className="text-xl font-bold text-blue-600">{free.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">₹0 charged</p>
            </div>
            <div className="rounded-xl border bg-white p-4 shadow-sm">
              <p className="text-xs text-muted-foreground mb-1">Pending</p>
              <p className="text-xl font-bold text-yellow-600">{pending.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">awaiting payment</p>
            </div>
            <div className="rounded-xl border bg-white p-4 shadow-sm">
              <p className="text-xs text-muted-foreground mb-1">This page</p>
              <p className="text-xl font-bold text-gray-800">{bookings.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">of {total} total</p>
            </div>
          </div>
        );
      })()}

      <div className="rounded-md border bg-white shadow-sm overflow-x-auto w-full">
        <Table className="min-w-[1250px]">
          <TableHeader className="bg-muted">
            <TableRow>
              {tab === "bookings" ? (
                <>
                  <TableHead className="font-semibold text-left">Reference</TableHead>
                  <TableHead className="font-semibold text-left">Patient ID</TableHead>
                  <TableHead className="font-semibold text-left">Patient</TableHead>
                  <TableHead className="font-semibold text-left">Doctor ID</TableHead>
                  <TableHead className="font-semibold text-left">Doctor</TableHead>
                  <TableHead className="font-semibold text-left">Payment status</TableHead>
                  <TableHead className="font-semibold text-left">Amount</TableHead>
                  <TableHead className="font-semibold text-left">Email</TableHead>
                  <TableHead className="font-semibold text-left">Phone</TableHead>
                  <TableHead className="font-semibold text-left">Service</TableHead>
                  <TableHead className="font-semibold text-left">Appointment</TableHead>
                  <TableHead className="font-semibold text-left">Booked at</TableHead>
                  <TableHead className="text-right font-semibold">Actions</TableHead>
                </>
              ) : (
                <>
                  <TableHead className="font-semibold">Last step / detail</TableHead>
                  <TableHead className="font-semibold">Patient</TableHead>
                  <TableHead className="font-semibold">Email</TableHead>
                  <TableHead className="font-semibold">Phone</TableHead>
                  <TableHead className="font-semibold">Doctor</TableHead>
                  <TableHead className="font-semibold">Service</TableHead>
                  <TableHead className="font-semibold">Slot</TableHead>
                  <TableHead className="font-semibold">Order ref</TableHead>
                  <TableHead className="font-semibold">Updated</TableHead>
                </>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={tab === "bookings" ? 13 : 9} className="h-28 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-teal-500 inline mr-2" />
                  <span className="text-muted-foreground">Loading…</span>
                </TableCell>
              </TableRow>
            ) : tab === "bookings" ? (
              bookings.length > 0 ? (
                bookings.map((b) => (
                  <TableRow key={b.id} className="hover:bg-gray-50">
                    <TableCell className="font-medium text-left">{b.booking_reference || "—"}</TableCell>
                    <TableCell className="text-sm font-semibold text-teal-600 text-left">
                      {b.customer_id}
                    </TableCell>
                    <TableCell className="text-left font-medium">{b.customer_name}</TableCell>
                    <TableCell className="text-sm font-semibold text-teal-600 text-left">
                      {b.doctor_id}
                    </TableCell>
                    <TableCell className="text-left font-medium">{b.doctor_name}</TableCell>
                    <TableCell className="text-left">
                      <Badge variant={paymentBadgeVariant(b.payment_status)}>
                        {b.payment_status || "—"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-semibold text-gray-900 whitespace-nowrap text-left">
                      {b.payment_status?.toLowerCase() === "free" ? (
                        <span className="text-blue-600 font-medium">Free</span>
                      ) : b.amount != null ? (
                        formatAmount(b.amount, b.currency)
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate text-left">{b.customer_email}</TableCell>
                    <TableCell className="text-left">{b.customer_mobile}</TableCell>
                    <TableCell className="text-left">{b.service_name}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-left">
                      {b.appointment_date}{" "}
                      {b.appointment_time ? String(b.appointment_time).slice(0, 5) : ""}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap text-left">
                      {b.created_at
                        ? new Date(b.created_at).toLocaleString(undefined, {
                            dateStyle: "short",
                            timeStyle: "short",
                          })
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditPaymentTarget(b)}
                        className="h-8 border-gray-300 bg-white hover:bg-gray-50 text-gray-700"
                      >
                        <Pencil className="h-3.5 w-3.5 mr-1" />
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={13} className="h-24 text-center text-muted-foreground">
                    No bookings match your filters.
                  </TableCell>
                </TableRow>
              )
            ) : funnel.length > 0 ? (
              funnel.map((r) => (
                <TableRow key={`${r.client_session_id}-${r.id}`} className="hover:bg-gray-50">
                  <TableCell>
                    <div className="flex flex-col gap-0.5 max-w-[260px]">
                      <Badge variant="outline" className="font-normal whitespace-normal text-left w-fit">
                        {STAGE_LABELS[r.stage] || r.stage}
                      </Badge>
                      {r.meta && typeof r.meta === "object" && r.meta !== null && (
                        <span className="text-xs text-muted-foreground break-words">
                          {r.stage === "flow_progress" && typeof r.meta.step === "string"
                            ? `Step: ${r.meta.step}`
                            : r.stage === "back_to_landing" && typeof r.meta.from_step === "string"
                              ? `From: ${r.meta.from_step}`
                              : null}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{r.patient_name || "—"}</TableCell>
                  <TableCell className="max-w-[180px] truncate">{r.email || "—"}</TableCell>
                  <TableCell>{r.phone || "—"}</TableCell>
                  <TableCell>{r.doctor_name || "—"}</TableCell>
                  <TableCell>{r.service_name || "—"}</TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    {r.appointment_date || "—"}{" "}
                    {r.appointment_time ? String(r.appointment_time).slice(0, 5) : ""}
                  </TableCell>
                  <TableCell className="font-mono text-xs max-w-[120px] truncate">
                    {r.razorpay_order_id || "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {r.created_at
                      ? new Date(r.created_at).toLocaleString(undefined, {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      : "—"}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                  No funnel sessions match your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {!loading && (
        <ListPagination
          page={page}
          pageSize={DEFAULT_LIST_PAGE_SIZE}
          total={total}
          onPageChange={setPage}
        />
      )}

      <EditPaymentModal
        open={!!editPaymentTarget}
        onOpenChange={(o) => !o && setEditPaymentTarget(null)}
        booking={editPaymentTarget}
        onSuccess={() => setListVersion((v) => v + 1)}
      />
    </div>
  );
}
