"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2, Download, Search, Filter, TrendingUp, Users,
  IndianRupee, Stethoscope, ChevronUp, ChevronDown,
  ChevronsUpDown, CheckSquare, Square, FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNotification } from "@/lib/notification-context";

// ─── Types ────────────────────────────────────────────────────────────────────
interface EarningRow {
  booking_id: number;
  booking_reference: string | null;
  appointment_date: string;
  doctor_id: number;
  doctor_name: string;
  specialization: string;
  patient_name: string;
  patient_mobile: string;
  service_name: string;
  payment_status: string;
  booking_status: string;
  amount: number;
  currency: string;
}

interface DoctorSummary {
  doctor_id: number;
  doctor_name: string;
  specialization: string;
  total_patients: number;
  total_bookings: number;
  total_earned: number;
  currency: string;
  rows: EarningRow[];
}

type SortKey = "doctor_name" | "total_patients" | "total_bookings" | "total_earned";
type SortDir = "asc" | "desc";
type ReportPeriod = "weekly" | "monthly" | "yearly";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatCurrency(amount: number, currency = "INR") {
  if (currency === "USD")
    return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function paymentBadgeClass(status: string) {
  switch (status.toLowerCase()) {
    case "paid":    return "bg-green-100 text-green-700";
    case "free":    return "bg-blue-100 text-blue-700";
    case "cash":    return "bg-emerald-100 text-emerald-700";
    case "upi":     return "bg-purple-100 text-purple-700";
    case "neft":    return "bg-indigo-100 text-indigo-700";
    case "pending": return "bg-yellow-100 text-yellow-700";
    case "failed":  return "bg-red-100 text-red-700";
    default:        return "bg-gray-100 text-gray-600";
  }
}

/** Return ISO date strings [from, to] for the given period relative to today */
function getPeriodRange(period: ReportPeriod): { from: string; to: string; label: string } {
  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  if (period === "weekly") {
    const day = today.getDay(); // 0=Sun
    const mon = new Date(today); mon.setDate(today.getDate() - ((day + 6) % 7));
    const sun = new Date(mon);   sun.setDate(mon.getDate() + 6);
    return { from: iso(mon), to: iso(sun), label: `Week ${iso(mon)} – ${iso(sun)}` };
  }
  if (period === "monthly") {
    const from = new Date(today.getFullYear(), today.getMonth(), 1);
    const to   = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { from: iso(from), to: iso(to), label: `${today.toLocaleString("en-IN", { month: "long", year: "numeric" })}` };
  }
  // yearly
  const from = new Date(today.getFullYear(), 0, 1);
  const to   = new Date(today.getFullYear(), 11, 31);
  return { from: iso(from), to: iso(to), label: `Year ${today.getFullYear()}` };
}

// ─── Export builder ───────────────────────────────────────────────────────────
function buildAndDownloadCSV(
  summaries: DoctorSummary[],
  periodLabel: string,
  dateFrom: string,
  dateTo: string,
) {
  const lines: string[] = [];
  lines.push(`"Doctor Earnings Report"`);
  lines.push(`"Period:","${periodLabel}"`);
  lines.push(`"Date Range:","${dateFrom} to ${dateTo}"`);
  lines.push(`"Generated:","${new Date().toLocaleString("en-IN")}"`);
  lines.push(``);

  // Summary
  lines.push(`"SUMMARY"`);
  lines.push([
    "Doctor Name", "Specialization", "Total Patients", "Total Bookings", "Total Earned",
  ].map((h) => `"${h}"`).join(","));
  for (const s of summaries) {
    lines.push([`"${s.doctor_name}"`, `"${s.specialization}"`, s.total_patients, s.total_bookings, s.total_earned].join(","));
  }
  lines.push(``);

  // Detail
  lines.push(`"DETAILED BREAKDOWN"`);
  lines.push([
    "Doctor Name", "Specialization", "Booking Ref", "Appointment Date",
    "Patient Name", "Patient Mobile", "Service", "Payment Status", "Booking Status", "Amount", "Currency",
  ].map((h) => `"${h}"`).join(","));
  for (const s of summaries) {
    for (const r of s.rows) {
      // Filter rows to the period range
      if (r.appointment_date < dateFrom || r.appointment_date > dateTo) continue;
      lines.push([
        `"${s.doctor_name}"`, `"${s.specialization}"`,
        `"${r.booking_reference || ""}"`, `"${r.appointment_date}"`,
        `"${r.patient_name}"`, `"${r.patient_mobile}"`,
        `"${r.service_name}"`, `"${r.payment_status}"`, `"${r.booking_status}"`,
        r.amount, `"${r.currency}"`,
      ].join(","));
    }
  }

  const csv  = "\uFEFF" + lines.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `doctor-earnings-${periodLabel.replace(/[\s–:\/]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function DoctorEarningsPage() {
  const { error: notifyError } = useNotification();

  const [rows, setRows]               = useState<EarningRow[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [dateFrom, setDateFrom]       = useState("");
  const [dateTo, setDateTo]           = useState("");
  const [expandedId, setExpandedId]   = useState<number | null>(null);
  const [sortKey, setSortKey]         = useState<SortKey>("total_earned");
  const [sortDir, setSortDir]         = useState<SortDir>("desc");
  const [selected, setSelected]       = useState<Set<number>>(new Set());
  const [activePeriod, setActivePeriod] = useState<ReportPeriod | null>(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchEarnings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo)   params.set("date_to",   dateTo);
      const res    = await fetch(`/api/doctor/earnings?${params.toString()}`);
      const result = await res.json();
      if (result.success) setRows(result.data);
      else notifyError("Failed to load earnings data");
    } catch { notifyError("Failed to load earnings data"); }
    finally { setLoading(false); }
  }, [dateFrom, dateTo, notifyError]);

  useEffect(() => { fetchEarnings(); }, [fetchEarnings]);

  // ── Aggregate by doctor ────────────────────────────────────────────────────
  const summaries = useMemo<DoctorSummary[]>(() => {
    const map = new Map<number, DoctorSummary>();
    for (const r of rows) {
      if (!map.has(r.doctor_id)) {
        map.set(r.doctor_id, {
          doctor_id: r.doctor_id, doctor_name: r.doctor_name,
          specialization: r.specialization, total_patients: 0,
          total_bookings: 0, total_earned: 0, currency: r.currency, rows: [],
        });
      }
      const s = map.get(r.doctor_id)!;
      s.total_bookings += 1;
      s.total_earned   += r.amount;
      s.rows.push(r);
    }
    for (const s of map.values()) {
      s.total_patients = new Set(s.rows.map((r) => r.patient_name + r.patient_mobile)).size;
    }
    return [...map.values()];
  }, [rows]);

  // ── Filter + sort ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return summaries
      .filter((s) => !q || s.doctor_name.toLowerCase().includes(q) || s.specialization.toLowerCase().includes(q))
      .sort((a, b) => {
        const mul = sortDir === "asc" ? 1 : -1;
        if (sortKey === "doctor_name") return mul * a.doctor_name.localeCompare(b.doctor_name);
        return mul * (a[sortKey] - b[sortKey]);
      });
  }, [summaries, search, sortKey, sortDir]);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const totalRevenue  = summaries.reduce((s, d) => s + d.total_earned, 0);
  const totalPatients = new Set(rows.map((r) => r.patient_name + r.patient_mobile)).size;
  const totalBookings = rows.length;

  // ── Checkbox helpers ───────────────────────────────────────────────────────
  const allIds       = filtered.map((s) => s.doctor_id);
  const allChecked   = allIds.length > 0 && allIds.every((id) => selected.has(id));
  const someChecked  = allIds.some((id) => selected.has(id));

  function toggleAll() {
    if (allChecked) setSelected(new Set());
    else setSelected(new Set(allIds));
  }
  function toggleOne(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // ── Sort helper ────────────────────────────────────────────────────────────
  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  }
  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronsUpDown className="h-3.5 w-3.5 text-gray-400" />;
    return sortDir === "asc"
      ? <ChevronUp className="h-3.5 w-3.5 text-teal-600" />
      : <ChevronDown className="h-3.5 w-3.5 text-teal-600" />;
  }

  // ── Download handler ───────────────────────────────────────────────────────
  function handleDownload(period: ReportPeriod) {
    const selectedSummaries = filtered.filter((s) => selected.has(s.doctor_id));
    if (selectedSummaries.length === 0) return;
    const { from, to, label } = getPeriodRange(period);
    buildAndDownloadCSV(selectedSummaries, label, from, to);
    setActivePeriod(null);
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Doctor Earnings</h2>
          <p className="text-gray-500 mt-1">Revenue generated per doctor based on completed appointments</p>
        </div>
      </div>

      {/* ── Stats cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue",   value: formatCurrency(totalRevenue), icon: IndianRupee, bg: "bg-teal-50",   color: "text-teal-600"  },
          { label: "Total Bookings",  value: totalBookings,                 icon: TrendingUp,  bg: "bg-blue-50",   color: "text-blue-600"  },
          { label: "Unique Patients", value: totalPatients,                 icon: Users,       bg: "bg-purple-50", color: "text-purple-600" },
          { label: "Doctors",         value: summaries.length,              icon: Stethoscope, bg: "bg-orange-50", color: "text-orange-600" },
        ].map((s) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center gap-3">
            <div className={`${s.bg} p-2.5 rounded-xl shrink-0`}>
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold text-gray-900 truncate">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Filters ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-col sm:flex-row gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input type="text" placeholder="Search doctor or specialization…" value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-4 w-4 text-gray-400 shrink-0" />
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500" />
          <span className="text-gray-400 text-sm">to</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500" />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(""); setDateTo(""); }}
              className="text-xs text-gray-400 hover:text-red-500 transition-colors">Clear</button>
          )}
        </div>
      </motion.div>

      {/* ── Download bar — appears when doctors are selected ── */}
      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="bg-teal-700 text-white rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 shadow-lg"
          >
            <div className="flex items-center gap-2 flex-1">
              <FileSpreadsheet className="h-5 w-5 text-teal-200 shrink-0" />
              <span className="font-semibold text-sm">
                {selected.size} doctor{selected.size > 1 ? "s" : ""} selected — download report as:
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {(["weekly", "monthly", "yearly"] as ReportPeriod[]).map((p) => (
                <button
                  key={p}
                  onClick={() => handleDownload(p)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-teal-800 font-semibold text-xs hover:bg-teal-50 transition-colors capitalize shadow-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  {p === "weekly" ? "This Week" : p === "monthly" ? "This Month" : "This Year"}
                </button>
              ))}
              <button
                onClick={() => setSelected(new Set())}
                className="text-xs text-teal-200 hover:text-white transition-colors ml-2"
              >
                Clear selection
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Main table ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-gray-400">
            <Stethoscope className="h-12 w-12 opacity-30" />
            <p className="text-sm">No earnings data found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {/* Select-all checkbox */}
                  <th className="px-4 py-3.5 w-10">
                    <button onClick={toggleAll} className="flex items-center justify-center text-teal-600 hover:text-teal-800 transition-colors">
                      {allChecked
                        ? <CheckSquare className="h-4.5 w-4.5" />
                        : someChecked
                          ? <CheckSquare className="h-4.5 w-4.5 opacity-50" />
                          : <Square className="h-4.5 w-4.5 text-gray-400" />}
                    </button>
                  </th>
                  <th className="text-left px-4 py-3.5 font-semibold text-gray-600 whitespace-nowrap">#</th>
                  {([
                    { key: "doctor_name",    label: "Doctor"         },
                    { key: "total_patients", label: "Patients Seen"  },
                    { key: "total_bookings", label: "Total Bookings" },
                    { key: "total_earned",   label: "Total Earned"   },
                  ] as { key: SortKey; label: string }[]).map((col) => (
                    <th key={col.key} onClick={() => handleSort(col.key)}
                      className="text-left px-4 py-3.5 font-semibold text-gray-600 whitespace-nowrap cursor-pointer select-none hover:text-teal-700 transition-colors">
                      <span className="flex items-center gap-1.5">{col.label}<SortIcon col={col.key} /></span>
                    </th>
                  ))}
                  <th className="text-left px-4 py-3.5 font-semibold text-gray-600 whitespace-nowrap">Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, idx) => (
                  <>
                    {/* ── Summary row ── */}
                    <tr key={s.doctor_id}
                      className={`border-b border-gray-100 transition-colors ${
                        selected.has(s.doctor_id) ? "bg-teal-50" : expandedId === s.doctor_id ? "bg-teal-50/30" : "hover:bg-gray-50"
                      }`}>
                      {/* Row checkbox */}
                      <td className="px-4 py-4">
                        <button onClick={() => toggleOne(s.doctor_id)}
                          className="flex items-center justify-center text-teal-600 hover:text-teal-800 transition-colors">
                          {selected.has(s.doctor_id)
                            ? <CheckSquare className="h-4 w-4" />
                            : <Square className="h-4 w-4 text-gray-400" />}
                        </button>
                      </td>
                      <td className="px-4 py-4 text-gray-400 font-mono text-xs">{idx + 1}</td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-gray-900">{s.doctor_name}</p>
                        {s.specialization && <p className="text-xs text-gray-400 mt-0.5">{s.specialization}</p>}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 font-medium text-gray-800">
                          <Users className="h-3.5 w-3.5 text-purple-400" />{s.total_patients}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 font-medium text-gray-800">
                          <TrendingUp className="h-3.5 w-3.5 text-blue-400" />{s.total_bookings}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-lg font-bold text-teal-700">{formatCurrency(s.total_earned, s.currency)}</span>
                      </td>
                      <td className="px-4 py-4">
                        <button onClick={() => setExpandedId(expandedId === s.doctor_id ? null : s.doctor_id)}
                          className="text-xs font-medium text-teal-600 hover:text-teal-800 border border-teal-200 hover:border-teal-400 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1">
                          {expandedId === s.doctor_id
                            ? <><ChevronUp className="h-3.5 w-3.5" />Hide</>
                            : <><ChevronDown className="h-3.5 w-3.5" />View</>}
                        </button>
                      </td>
                    </tr>

                    {/* ── Expanded detail rows ── */}
                    {expandedId === s.doctor_id && (
                      <tr key={`${s.doctor_id}-detail`}>
                        <td colSpan={7} className="px-0 py-0 bg-gray-50/80">
                          <div className="overflow-x-auto border-t border-b border-teal-100">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="bg-teal-50 text-teal-800">
                                  {["Booking Ref","Date","Patient","Mobile","Service","Payment","Status","Amount"].map((h) => (
                                    <th key={h} className="text-left px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {s.rows.map((r) => (
                                  <tr key={r.booking_id} className="border-t border-gray-100 hover:bg-white transition-colors">
                                    <td className="px-4 py-2.5 font-mono text-gray-500">{r.booking_reference || `#${r.booking_id}`}</td>
                                    <td className="px-4 py-2.5 whitespace-nowrap text-gray-700">{formatDate(r.appointment_date)}</td>
                                    <td className="px-4 py-2.5 font-medium text-gray-800 whitespace-nowrap">{r.patient_name}</td>
                                    <td className="px-4 py-2.5 text-gray-500">{r.patient_mobile}</td>
                                    <td className="px-4 py-2.5 text-gray-700 whitespace-nowrap">{r.service_name}</td>
                                    <td className="px-4 py-2.5">
                                      <span className={`px-2 py-0.5 rounded-full font-medium ${paymentBadgeClass(r.payment_status)}`}>
                                        {r.payment_status}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-gray-600">{r.booking_status}</td>
                                    <td className="px-4 py-2.5 font-semibold text-teal-700 whitespace-nowrap">
                                      {r.amount > 0 ? formatCurrency(r.amount, r.currency) : <span className="text-blue-500">Free</span>}
                                    </td>
                                  </tr>
                                ))}
                                <tr className="bg-teal-50 border-t-2 border-teal-200">
                                  <td colSpan={7} className="px-4 py-2.5 font-semibold text-teal-800 text-right">
                                    Total Earned by Dr. {s.doctor_name}
                                  </td>
                                  <td className="px-4 py-2.5 font-bold text-teal-800 whitespace-nowrap">
                                    {formatCurrency(s.total_earned, s.currency)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}

                {/* ── Grand total ── */}
                <tr className="bg-gray-900 text-white">
                  <td colSpan={5} className="px-5 py-4 font-bold text-right text-sm">Grand Total</td>
                  <td className="px-5 py-4 font-bold text-lg text-teal-300">
                    {formatCurrency(filtered.reduce((s, d) => s + d.total_earned, 0))}
                  </td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* ── Helper hint ── */}
      {!loading && filtered.length > 0 && selected.size === 0 && (
        <p className="text-center text-xs text-gray-400 pb-2">
          ☑ Select one or more doctors using the checkboxes to enable the download options
        </p>
      )}
    </div>
  );
}
