import { NextResponse } from "next/server";
import { wahaScreenshot } from "@/lib/waha";
import { getResolvedWhatsAppCredentials } from "@/lib/whatsapp-settings";

export async function GET() {
  try {
    const config = await getResolvedWhatsAppCredentials();
    if (!config) {
      return NextResponse.json(
        { error: "WhatsApp gateway is not configured" },
        { status: 400 },
      );
    }
    const qr = await wahaScreenshot(
      config.base_url,
      config.api_key,
      config.session_name || "default",
    );
    if (!qr.ok) {
      return NextResponse.json(
        { error: "Could not load QR code. Try starting the session again." },
        { status: 500 },
      );
    }
    return NextResponse.json(
      {
        success: true,
        data: qr.data,
        mimetype: qr.mimetype,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
          Pragma: "no-cache",
        },
      },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
