import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const ALLOWED_STAGES = new Set([
  "flow_progress",
  "back_to_landing",
  "page_exit_before_confirm",
  "confirm_clicked",
  "order_created",
  "checkout_opened",
  "modal_dismissed",
  "payment_failed",
  "booking_completed",
]);

function trunc(s: unknown, max: number): string | null {
  if (s === null || s === undefined) return null;
  const t = String(s).trim();
  if (!t) return null;
  return t.length > max ? t.slice(0, max) : t;
}

/**
 * Public endpoint: records checkout funnel steps from the appointment page (no amounts).
 */
export async function POST(request: NextRequest) {
  if (!serviceKey) {
    return NextResponse.json(
      { error: "Server configuration error" },
      { status: 500 },
    );
  }

  try {
    const body = await request.json();
    const {
      client_session_id,
      stage,
      email,
      phone,
      patient_name,
      doctor_id,
      service_id,
      appointment_date,
      appointment_time,
      appointment_end_time,
      razorpay_order_id,
      meta,
    } = body;

    if (!client_session_id || typeof client_session_id !== "string") {
      return NextResponse.json(
        { error: "client_session_id is required" },
        { status: 400 },
      );
    }

    const uuidOk =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        client_session_id,
      );
    if (!uuidOk) {
      return NextResponse.json(
        { error: "Invalid client_session_id" },
        { status: 400 },
      );
    }

    if (!stage || typeof stage !== "string" || !ALLOWED_STAGES.has(stage)) {
      return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const row = {
      client_session_id,
      stage,
      email: trunc(email, 320),
      phone: trunc(phone, 64),
      patient_name: trunc(patient_name, 200),
      doctor_id:
        doctor_id != null && Number.isFinite(Number(doctor_id))
          ? Number(doctor_id)
          : null,
      service_id:
        service_id != null && Number.isFinite(Number(service_id))
          ? Number(service_id)
          : null,
      appointment_date: trunc(appointment_date, 32),
      appointment_time: trunc(appointment_time, 32),
      appointment_end_time: trunc(appointment_end_time, 32),
      razorpay_order_id: trunc(razorpay_order_id, 120),
      meta:
        meta && typeof meta === "object" && meta !== null && !Array.isArray(meta)
          ? meta
          : null,
    };

    const { error } = await supabase
      .schema("doctor_booking_system")
      .from("checkout_funnel_events")
      .insert(row);

    if (error) {
      console.error("[checkout-funnel/log]", error);
      return NextResponse.json(
        { error: "Failed to record event", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[checkout-funnel/log]", e);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
