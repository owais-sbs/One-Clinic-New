import { NextRequest, NextResponse } from "next/server";
import { provisionZoomUserForDoctorEmail } from "@/lib/zoom";

/**
 * Ensures a Zoom user exists for this email (same logic as “Resend Zoom activation email”).
 * - No user → create (POST /users) + assistant attach
 * - Pending/inactive → remove + recreate (fresh invite)
 * - Active → no-op
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = (body?.email || "").trim();
    const doctorName = (body?.full_name || body?.doctor_name || "").trim() || "Doctor";

    if (!email) {
      return NextResponse.json(
        { ok: false, error: "Missing required field: email" },
        { status: 400 },
      );
    }

    const zoomUserCreateAction = (process.env.ZOOM_USER_CREATE_ACTION || "create").trim();
    const allowedActions = new Set(["create", "autoCreate", "custCreate", "ssoCreate"]);
    if (!allowedActions.has(zoomUserCreateAction)) {
      return NextResponse.json(
        {
          ok: false,
          error: `Invalid ZOOM_USER_CREATE_ACTION. Must be one of: ${Array.from(
            allowedActions,
          ).join(", ")}`,
        },
        { status: 500 },
      );
    }

    const zoomUserCreateTypeRaw = process.env.ZOOM_USER_CREATE_TYPE || "1";
    const zoomUserCreateType = Number(zoomUserCreateTypeRaw);
    const allowedTypes = new Set([1, 2, 3]);
    if (!allowedTypes.has(zoomUserCreateType)) {
      return NextResponse.json(
        {
          ok: false,
          error: `Invalid ZOOM_USER_CREATE_TYPE. Must be one of: 1(basic),2(pro),3(corp). Received: ${zoomUserCreateTypeRaw}`,
        },
        { status: 500 },
      );
    }

    const accountId = process.env.ZOOM_ACCOUNT_ID;
    const clientId = process.env.ZOOM_CLIENT_ID;
    const clientSecret = process.env.ZOOM_CLIENT_SECRET;
    if (!accountId || !clientId || !clientSecret) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Missing Zoom OAuth env vars: ZOOM_ACCOUNT_ID/ZOOM_CLIENT_ID/ZOOM_CLIENT_SECRET",
        },
        { status: 500 },
      );
    }

    const result = await provisionZoomUserForDoctorEmail({ email, doctorName });

    if (result.ok === false) {
      return NextResponse.json(
        { ok: false, error: (result as { error: string }).error },
        { status: 502 },
      );
    }

    if (result.outcome === "already_active") {
      return NextResponse.json({
        ok: true,
        created: false,
        zoom_user_id: result.zoom_user_id,
        notice: undefined,
      });
    }

    return NextResponse.json({
      ok: true,
      created: true,
      zoom_user_id: result.zoom_user_id,
      notice:
        zoomUserCreateAction === "create"
          ? "Zoom will send an activation email to this address. The doctor may not be able to manage the meeting until activation completes."
          : undefined,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : typeof error === "string" ? error : String(error);
    return NextResponse.json(
      { ok: false, error: message || "Failed to ensure Zoom user" },
      { status: 500 },
    );
  }
}
