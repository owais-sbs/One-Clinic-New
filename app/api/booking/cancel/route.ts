import { NextRequest, NextResponse } from "next/server";
import {
  notifyWhatsAppText,
} from "@/lib/whatsapp-booking-notify";
import { fetchWhatsAppConfigRow } from "@/lib/whatsapp-settings";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function errorToMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return String(error);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const bookingId = body?.booking_id;

    if (bookingId === undefined || bookingId === null || Number.isNaN(Number(bookingId))) {
      return NextResponse.json(
        { success: false, error: "booking_id is required" },
        { status: 400 },
      );
    }

    const id = Number(bookingId);
    const reason = (body?.reason || "").trim();
    const updatedAt = new Date().toISOString();

    const headers = {
      apikey: supabaseAnonKey!,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      "Accept-Profile": "doctor_booking_system",
      "Content-Profile": "doctor_booking_system",
    };

    const readHeaders = {
      apikey: supabaseAnonKey!,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
    };

    const fetchUrl = `${supabaseUrl}/rest/v1/bookings?id=eq.${id}&select=id,booking_reference,customer_id,doctor_id,appointment_date,appointment_time,customers(name,mobile),doctors(doctor_name,mobile)`;
    const fetchRes = await fetch(fetchUrl, { method: "GET", headers: readHeaders });

    if (!fetchRes.ok) {
      const err = await fetchRes.json().catch(() => ({}));
      return NextResponse.json(
        {
          success: false,
          error: "Failed to load appointment",
          details: (err as { message?: string })?.message,
        },
        { status: 500 },
      );
    }

    const beforeRows = (await fetchRes.json()) as Record<string, unknown>[];
    const before = beforeRows?.[0];
    if (!before) {
      return NextResponse.json(
        { success: false, error: "Appointment not found" },
        { status: 404 },
      );
    }

    const url = `${supabaseUrl}/rest/v1/bookings?id=eq.${id}`;
    const response = await fetch(url, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        booking_status: "Cancelled",
        updated_at: updatedAt,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      console.error("Cancel booking failed:", err);
      return NextResponse.json(
        {
          success: false,
          error: "Failed to cancel appointment",
          details: (err as { message?: string })?.message,
        },
        { status: 500 },
      );
    }

    const rows = await response.json();
    const row = Array.isArray(rows) ? rows[0] : rows;

    const cust = before.customers as
      | { name?: string | null; mobile?: string | null }
      | null
      | undefined;
    const doc = before.doctors as { doctor_name?: string | null; mobile?: string | null } | null | undefined;
    const doctorName = (doc?.doctor_name || "").trim() || "—";
    const patientName = (cust?.name || "there").trim();
    const firstName = (patientName.split(/\s+/)[0] || "there");
    const ref =
      (before.booking_reference as string) ||
      `BK${String(id).padStart(6, "0")}`;
    const appointmentWhen = `${before.appointment_date} at ${before.appointment_time}`;

    // Notify patient
    await notifyWhatsAppText({
      bookingId: id,
      customerId: Number(before.customer_id),
      phone: cust?.mobile,
      message:
        `Hi ${firstName}, your appointment has been cancelled by the clinic.\n` +
        `Ref: ${ref}\n` +
        `Doctor: ${doctorName}\n` +
        `When: ${appointmentWhen}` +
        (reason ? `\nReason: ${reason}` : "") +
        `\n\nPlease contact us if you have any questions.`,
    });

    // Notify doctor
    await notifyWhatsAppText({
      bookingId: id,
      customerId: Number(before.customer_id),
      phone: doc?.mobile,
      message:
        `Hi Dr. ${doctorName}, an appointment has been cancelled by the admin.\n` +
        `Ref: ${ref}\n` +
        `Patient: ${patientName}\n` +
        `When: ${appointmentWhen}` +
        (reason ? `\nReason: ${reason}` : ""),
    });

    const waConfigRow = await fetchWhatsAppConfigRow();
    const adminPhone = waConfigRow?.admin_phone || waConfigRow?.owner_phone;

    // Notify admin
    await notifyWhatsAppText({
      bookingId: id,
      customerId: Number(before.customer_id),
      phone: adminPhone,
      message:
        `Admin: Appointment cancelled\n` +
        `Ref: ${ref}\n` +
        `Doctor: ${doctorName}\n` +
        `Patient: ${patientName}\n` +
        `When: ${appointmentWhen}` +
        (reason ? `\nReason: ${reason}` : ""),
    });

    return NextResponse.json({
      success: true,
      message: "Appointment cancelled",
      data: row,
    });
  } catch (error: unknown) {
    console.error("Cancel booking API error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error", details: errorToMessage(error) },
      { status: 500 },
    );
  }
}
