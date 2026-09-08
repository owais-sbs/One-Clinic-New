import { NextRequest, NextResponse } from "next/server";
import { findZoomUserIdByEmail } from "@/lib/zoom";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = (searchParams.get("email") || "").trim();

    if (!email) {
      return NextResponse.json(
        { ok: false, error: "Missing required query param: email" },
        { status: 400 },
      );
    }

    const zoomUserId = await findZoomUserIdByEmail(email);
    return NextResponse.json({ ok: true, exists: !!zoomUserId, zoom_user_id: zoomUserId });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : typeof error === "string" ? error : String(error);
    return NextResponse.json(
      {
        ok: false,
        error:
          message ||
          "Failed to validate Zoom host user. Ensure your Zoom app has required scopes for listing users (e.g. user:read:admin).",
      },
      { status: 500 },
    );
  }
}

