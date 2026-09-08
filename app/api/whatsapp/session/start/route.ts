import { NextResponse } from "next/server";
import { wahaStartSession } from "@/lib/waha";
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
    const start = await wahaStartSession(
      config.base_url,
      config.api_key,
      config.session_name || "default",
    );
    if (!start.ok) {
      const errText = String(start.error || "");
      const status =
        errText.includes("401") || errText.toLowerCase().includes("unauthorized")
          ? 401
          : 500;
      return NextResponse.json(
        { error: "Could not start session. Check gateway credentials." },
        { status },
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
