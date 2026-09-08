import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/**
 * Soft-delete patient (customer): hides from admin lists; bookings/history unchanged.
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
    const customerId = Number(idParam);
    if (!Number.isFinite(customerId) || customerId <= 0) {
      return NextResponse.json({ error: "Invalid patient id" }, { status: 400 });
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const db = supabase.schema("doctor_booking_system");

    const { data: row, error: fetchErr } = await db
      .from("customers")
      .select("id,deleted_at")
      .eq("id", customerId)
      .maybeSingle();

    if (fetchErr) {
      console.error("[customer soft-delete] fetch:", fetchErr);
      return NextResponse.json(
        { error: "Failed to load patient", details: fetchErr.message },
        { status: 500 },
      );
    }
    if (!row) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    if (row.deleted_at) {
      return NextResponse.json(
        { error: "This patient is already removed.", already_deleted: true },
        { status: 409 },
      );
    }

    const now = new Date().toISOString();

    const { error: patchErr } = await db
      .from("customers")
      .update({ deleted_at: now, updated_at: now })
      .eq("id", customerId);

    if (patchErr) {
      console.error("[customer soft-delete] patch:", patchErr);
      return NextResponse.json(
        { error: "Failed to remove patient", details: patchErr.message },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Patient removed from the directory. Past bookings and records are kept.",
      soft_deleted: true,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[customer soft-delete]", error);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
