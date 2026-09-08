import { NextRequest, NextResponse } from "next/server";
import {
  fetchWhatsAppConfigRow,
  sanitizeWhatsAppConfigForClient,
} from "@/lib/whatsapp-settings";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function headers(content = false) {
  return {
    apikey: supabaseAnonKey || "",
    Authorization: `Bearer ${supabaseAnonKey}`,
    "Accept-Profile": "doctor_booking_system",
    ...(content
      ? {
          "Content-Type": "application/json",
          "Content-Profile": "doctor_booking_system",
          Prefer: "return=representation",
        }
      : {}),
  };
}

export async function GET() {
  try {
    const row = await fetchWhatsAppConfigRow();
    return NextResponse.json({
      success: true,
      data: sanitizeWhatsAppConfigForClient(row),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const existing = await fetchWhatsAppConfigRow();

    const bodyBase = typeof body.base_url === "string" ? body.base_url.trim() : "";
    const bodyKey = typeof body.api_key === "string" ? body.api_key.trim() : "";

    const base_url =
      bodyBase ||
      (existing?.base_url || "").trim() ||
      process.env.WAHA_BASE_URL?.trim() ||
      "";
    const api_key =
      bodyKey ||
      (existing?.api_key || "").trim() ||
      process.env.WAHA_API_KEY?.trim() ||
      "";
    const owner_phone = (body.owner_phone || "").trim() || null;
    const admin_phone = (body.admin_phone || "").trim() || null;
    const session_name = (body.session_name || "default").trim() || "default";
    const is_enabled = body.is_enabled !== false;

    if (!base_url || !api_key) {
      return NextResponse.json(
        {
          error:
            "Gateway URL and API key are required (set in environment or save once from a secure channel).",
        },
        { status: 400 },
      );
    }

    const getUrl = `${supabaseUrl}/rest/v1/whatsapp_config?select=id&order=id.desc&limit=1`;
    const existingRes = await fetch(getUrl, { method: "GET", headers: headers(false) });
    const existingRows = existingRes.ok ? await existingRes.json() : [];
    const existingId = existingRows?.[0]?.id as number | undefined;

    const payload = {
      base_url,
      api_key,
      owner_phone,
      admin_phone,
      session_name,
      is_enabled,
      updated_at: new Date().toISOString(),
    };

    const url = existingId
      ? `${supabaseUrl}/rest/v1/whatsapp_config?id=eq.${existingId}`
      : `${supabaseUrl}/rest/v1/whatsapp_config`;
    const method = existingId ? "PATCH" : "POST";
    const response = await fetch(url, {
      method,
      headers: headers(true),
      body: JSON.stringify(
        existingId
          ? payload
          : { ...payload, created_at: new Date().toISOString() },
      ),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: "Failed to save WhatsApp config", details: errText },
        { status: 500 },
      );
    }

    const saved = await fetchWhatsAppConfigRow();
    return NextResponse.json({
      success: true,
      data: sanitizeWhatsAppConfigForClient(saved),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
