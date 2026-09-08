import { NextRequest, NextResponse } from "next/server";
import {
  clampPageSize,
  ilikePattern,
  parseContentRangeTotal,
} from "@/lib/list-pagination";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const BOOKING_SELECT =
  "id,booking_reference,customer_id,doctor_id,service_id,appointment_date,appointment_time,appointment_end_time,booking_status,payment_status,created_at,customers(id,name,email,mobile),doctors(id,doctor_name),services(id,service_name)";

type BookingRow = {
  id: number;
  booking_reference: string | null;
  customer_id: number;
  doctor_id: number;
  payment_status: string | null;
  appointment_date: string;
  appointment_time: string;
  appointment_end_time: string | null;
  booking_status: string | null;
  created_at: string;
  customers?: { name?: string | null; email?: string | null; mobile?: string | null } | null;
  doctors?: { doctor_name?: string | null } | null;
  services?: { service_name?: string | null } | null;
};

type FunnelLatestRow = {
  id: number;
  client_session_id: string;
  stage: string;
  email: string | null;
  phone: string | null;
  patient_name: string | null;
  doctor_id: number | null;
  service_id: number | null;
  doctor_name: string | null;
  service_name: string | null;
  appointment_date: string | null;
  appointment_time: string | null;
  appointment_end_time: string | null;
  razorpay_order_id: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
};

const baseHeaders: Record<string, string> = {
  apikey: supabaseAnonKey!,
  Authorization: `Bearer ${supabaseAnonKey}`,
  "Accept-Profile": "doctor_booking_system",
};

/**
 * Admin: booking payment statuses (no amounts) + latest checkout funnel row per session.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tab = searchParams.get("tab") || "bookings";
    const pageNum = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = clampPageSize(searchParams.get("page_size"));
    const offset = (pageNum - 1) * pageSize;

    const dateFrom = searchParams.get("date_from")?.trim() || "";
    const dateTo = searchParams.get("date_to")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";

    if (tab === "funnel") {
      const preset = searchParams.get("preset")?.trim() || "all";
      const stageOnly = searchParams.get("stage")?.trim() || "";

      const params = new URLSearchParams();
      params.set("select", "*");
      params.set("order", "created_at.desc");
      params.set("limit", String(pageSize));
      params.set("offset", String(offset));

      if (stageOnly) {
        params.set("stage", `eq.${stageOnly}`);
      } else if (preset === "email_started_no_booking") {
        params.set("stage", "eq.confirm_clicked");
        params.set("email", "not.is.null");
      } else if (preset === "checkout_not_completed") {
        params.set("stage", "in.(modal_dismissed,payment_failed)");
      } else if (preset === "order_stuck_not_paid") {
        params.set("stage", "in.(order_created,checkout_opened)");
      } else if (preset === "left_without_confirm") {
        params.set("stage", "in.(page_exit_before_confirm,back_to_landing)");
      } else if (preset === "flow_step_only") {
        params.set("stage", "eq.flow_progress");
      }

      if (dateFrom && dateTo) {
        params.set(
          "and",
          `(created_at.gte.${dateFrom}T00:00:00,created_at.lte.${dateTo}T23:59:59.999)`,
        );
      } else if (dateFrom) {
        params.set("created_at", `gte.${dateFrom}T00:00:00`);
      } else if (dateTo) {
        params.set("created_at", `lte.${dateTo}T23:59:59.999`);
      }

      if (q) {
        const pattern = ilikePattern(q);
        params.set(
          "or",
          `(email.ilike.${pattern},phone.ilike.${pattern},patient_name.ilike.${pattern})`,
        );
      }

      const headers = { ...baseHeaders, Prefer: "count=exact" };

      const url = `${supabaseUrl}/rest/v1/v_checkout_funnel_latest?${params.toString()}`;
      const response = await fetch(url, { method: "GET", headers });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        console.error("v_checkout_funnel_latest fetch:", err);
        return NextResponse.json(
          { error: "Failed to load funnel data", details: err },
          { status: 500 },
        );
      }

      const rows = (await response.json()) as FunnelLatestRow[];
      const total = parseContentRangeTotal(response.headers.get("content-range"));

      const data = rows.map((r) => ({
        id: r.id,
        client_session_id: r.client_session_id,
        stage: r.stage,
        email: r.email,
        phone: r.phone,
        patient_name: r.patient_name,
        doctor_name: r.doctor_name,
        service_name: r.service_name,
        appointment_date: r.appointment_date,
        appointment_time: r.appointment_time,
        razorpay_order_id: r.razorpay_order_id,
        meta: r.meta,
        created_at: r.created_at,
      }));

      return NextResponse.json({
        success: true,
        tab: "funnel",
        data,
        total: total ?? data.length,
        page: pageNum,
        page_size: pageSize,
      });
    }

    /** Bookings: payment status only (no amounts — bookings table has none). */
    const paymentStatus = searchParams.get("payment_status")?.trim() || "";

    const params = new URLSearchParams();
    params.set("select", BOOKING_SELECT);
    params.set("order", "created_at.desc");
    params.set("limit", String(pageSize));
    params.set("offset", String(offset));

    if (paymentStatus && paymentStatus !== "all") {
      params.set("payment_status", `eq.${paymentStatus}`);
    }

    if (dateFrom && dateTo) {
      params.set(
        "and",
        `(created_at.gte.${dateFrom}T00:00:00,created_at.lte.${dateTo}T23:59:59.999)`,
      );
    } else if (dateFrom) {
      params.set("created_at", `gte.${dateFrom}T00:00:00`);
    } else if (dateTo) {
      params.set("created_at", `lte.${dateTo}T23:59:59.999`);
    }

    if (q) {
      const pattern = ilikePattern(q);
      const custParams = new URLSearchParams();
      custParams.set("select", "id");
      custParams.set("deleted_at", "is.null");
      custParams.set(
        "or",
        `(name.ilike.${pattern},email.ilike.${pattern},mobile.ilike.${pattern})`,
      );

      const custRes = await fetch(`${supabaseUrl}/rest/v1/customers?${custParams.toString()}`, {
        method: "GET",
        headers: baseHeaders,
      });
      const custRows = custRes.ok ? ((await custRes.json()) as { id: number }[]) : [];
      const customerIds = custRows.map((c) => c.id).filter((id) => typeof id === "number");

      const orParts: string[] = [`booking_reference.ilike.${pattern}`];
      if (customerIds.length > 0) {
        orParts.push(`customer_id.in.(${customerIds.join(",")})`);
      }
      params.set("or", `(${orParts.join(",")})`);
    }

    const headers = { ...baseHeaders, Prefer: "count=exact" };
    const apiUrl = `${supabaseUrl}/rest/v1/bookings?${params.toString()}`;
    const response = await fetch(apiUrl, { method: "GET", headers });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      console.error("payments overview bookings:", err);
      return NextResponse.json(
        { error: "Failed to load bookings", details: err },
        { status: 500 },
      );
    }

    const raw = (await response.json()) as BookingRow[];
    const total = parseContentRangeTotal(response.headers.get("content-range"));

    // Batch-fetch payment amounts from the payments table
    const bookingIds = raw.map((b) => b.id);
    const amountByBookingId = new Map<number, { amount: number; currency: string }>();
    if (bookingIds.length > 0) {
      const paymentsUrl = `${supabaseUrl}/rest/v1/payments?booking_id=in.(${bookingIds.join(",")})&select=booking_id,amount,currency&order=created_at.desc`;
      const paymentsRes = await fetch(paymentsUrl, { method: "GET", headers: baseHeaders });
      if (paymentsRes.ok) {
        const paymentRows = (await paymentsRes.json()) as { booking_id: number; amount: number; currency: string }[];
        for (const p of paymentRows) {
          if (!amountByBookingId.has(p.booking_id)) {
            amountByBookingId.set(p.booking_id, { amount: p.amount, currency: p.currency || "INR" });
          }
        }
      }
    }

    const data = raw.map((b) => ({
      id: b.id,
      booking_reference: b.booking_reference,
      customer_id: b.customer_id,
      doctor_id: b.doctor_id,
      payment_status: b.payment_status,
      amount: amountByBookingId.get(b.id)?.amount ?? null,
      currency: amountByBookingId.get(b.id)?.currency ?? null,
      appointment_date: b.appointment_date,
      appointment_time: b.appointment_time,
      appointment_end_time: b.appointment_end_time,
      booking_status: b.booking_status,
      customer_name: b.customers?.name ?? "—",
      customer_email: b.customers?.email ?? "—",
      customer_mobile: b.customers?.mobile ?? "—",
      doctor_name: b.doctors?.doctor_name ?? "—",
      service_name: b.services?.service_name ?? "—",
      created_at: b.created_at,
    }));

    return NextResponse.json({
      success: true,
      tab: "bookings",
      data,
      total: total ?? data.length,
      page: pageNum,
      page_size: pageSize,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("payments overview:", e);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
