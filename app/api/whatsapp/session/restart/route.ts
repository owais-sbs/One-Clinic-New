import { NextResponse } from "next/server";
import { wahaRestartSession } from "@/lib/waha";
import { getResolvedWhatsAppCredentials } from "@/lib/whatsapp-settings";

export async function POST() {
  try {
    const config = await getResolvedWhatsAppCredentials();
    if (!config) {
      return NextResponse.json(
        { error: "WhatsApp gateway is not configured" },
        { status: 400 },
      );
    }
    const restart = await wahaRestartSession(
      config.base_url,
      config.api_key,
      config.session_name || "default",
    );
    if (!restart.ok) {
      return NextResponse.json(
        { error: "Could not restart session." },
        { status: 500 },
      );
    }
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
