import { NextResponse } from "next/server";
import { wahaGetSession } from "@/lib/waha";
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
    const session = await wahaGetSession(
      config.base_url,
      config.api_key,
      config.session_name || "default",
    );
    if (!session.ok) {
      const errText = String(session.error || "");
      const status =
        errText.includes("401") || errText.toLowerCase().includes("unauthorized")
          ? 401
          : 500;
      return NextResponse.json(
        { error: "Could not load session status. Check gateway credentials and network." },
        { status },
      );
    }
    return NextResponse.json({
      success: true,
      data: {
        status: session.session?.status ?? session.session?.name ?? "unknown",
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
