import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/**
 * Soft-delete: hides doctor from lists, disables login, keeps bookings/prescriptions history.
 */
export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!serviceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured" },
      { status: 500 },
    );
  }

  try {
    const { id: idParam } = await context.params;
    const doctorId = Number(idParam);
    if (!Number.isFinite(doctorId) || doctorId <= 0) {
      return NextResponse.json({ error: "Invalid doctor id" }, { status: 400 });
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const db = supabase.schema("doctor_booking_system");

    const { data: doctor, error: fetchErr } = await db
      .from("doctors")
      .select("id,email,account_id,deleted_at")
      .eq("id", doctorId)
      .maybeSingle();

    if (fetchErr) {
      console.error("[doctor soft-delete] fetch:", fetchErr);
      return NextResponse.json(
        { error: "Failed to load doctor", details: fetchErr.message },
        { status: 500 },
      );
    }
    if (!doctor) {
      return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
    }

    if (doctor.deleted_at) {
      return NextResponse.json(
        { error: "This doctor is already removed.", already_deleted: true },
        { status: 409 },
      );
    }

    const now = new Date().toISOString();

    const { error: patchDoctorErr } = await db
      .from("doctors")
      .update({
        deleted_at: now,
        status: false,
        updated_at: now,
      })
      .eq("id", doctorId);

    if (patchDoctorErr) {
      console.error("[doctor soft-delete] patch doctor:", patchDoctorErr);
      return NextResponse.json(
        { error: "Failed to remove doctor", details: patchDoctorErr.message },
        { status: 500 },
      );
    }

    if (doctor.account_id) {
      const { error: patchAccountErr } = await db
        .from("accounts")
        .update({ status: false, updated_at: now })
        .eq("id", doctor.account_id);
      if (patchAccountErr) {
        console.error("[doctor soft-delete] patch account:", patchAccountErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Doctor removed from the directory. Past bookings and records are kept.",
      soft_deleted: true,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[doctor soft-delete]", error);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
