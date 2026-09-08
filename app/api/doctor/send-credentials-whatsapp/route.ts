import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { fetchWhatsAppConfigRow } from "@/lib/whatsapp-settings";
import { notifyWhatsAppText } from "@/lib/whatsapp-booking-notify";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function generateTempPassword(): string {
  const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(14);
  let s = "";
  for (let i = 0; i < 12; i++) {
    s += chars[bytes[i] % chars.length];
  }
  return s;
}

export async function POST(request: NextRequest) {
  try {
    if (!supabaseServiceRoleKey) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is required" },
        { status: 500 },
      );
    }

    const body = await request.json();
    const doctorId = Number(body?.doctor_id);
    const passwordRaw = body?.password;

    if (!Number.isFinite(doctorId) || doctorId <= 0) {
      return NextResponse.json({ error: "doctor_id is required" }, { status: 400 });
    }

    const password =
      typeof passwordRaw === "string" && passwordRaw.trim().length > 0
        ? passwordRaw.trim()
        : generateTempPassword();

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 },
      );
    }

    const headers = {
      apikey: supabaseServiceRoleKey,
      Authorization: `Bearer ${supabaseServiceRoleKey}`,
      "Content-Type": "application/json",
    };

    const doctorRes = await fetch(
      `${supabaseUrl}/rest/v1/doctors?id=eq.${doctorId}&select=id,doctor_name,email,mobile,account_id`,
      { headers: { ...headers, Accept: "application/json", "Accept-Profile": "doctor_booking_system" } },
    );

    if (!doctorRes.ok) {
      const err = await doctorRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: "Failed to load doctor", details: (err as { message?: string })?.message },
        { status: 500 },
      );
    }

    const doctors = (await doctorRes.json()) as Array<{
      id: number;
      doctor_name: string | null;
      email: string | null;
      mobile: string | null;
      account_id: number | null;
    }>;

    const doctor = doctors[0];
    if (!doctor?.email) {
      return NextResponse.json(
        { error: "Doctor has no email or was not found" },
        { status: 404 },
      );
    }

    if (!doctor.account_id) {
      return NextResponse.json(
        { error: "This doctor has no login account. Edit the doctor to create credentials first." },
        { status: 400 },
      );
    }

    let authUpdated = false;
    try {
      const rpcResponse = await fetch(`${supabaseUrl}/functions/v1/create-auth`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          email: doctor.email,
          password,
          role_name: "doctor",
          doctor_id: doctorId,
        }),
      });

      if (rpcResponse.ok) {
        authUpdated = true;
      } else {
        console.warn(`create-auth edge function returned ${rpcResponse.status}, updating password directly`);
        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey!, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        const db = supabase.schema("doctor_booking_system");
        const password_hash = await bcrypt.hash(password, 10);
        await db.from("accounts").update({ password_hash, updated_at: new Date().toISOString() }).eq("id", doctor.account_id);
        authUpdated = true;
      }
    } catch (edgeErr) {
      console.warn("Edge function call failed, updating password directly:", edgeErr);
      const supabase = createClient(supabaseUrl, supabaseServiceRoleKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const db = supabase.schema("doctor_booking_system");
      const password_hash = await bcrypt.hash(password, 10);
      await db.from("accounts").update({ password_hash, updated_at: new Date().toISOString() }).eq("id", doctor.account_id);
      authUpdated = true;
    }

    try {
      const waConfigRow = await fetchWhatsAppConfigRow();
      const doctorPhone = doctor.mobile;

      if (doctorPhone) {
        await notifyWhatsAppText({
          phone: doctorPhone,
          bookingId: null,
          customerId: null,
          message:
            `Hi ${doctor.doctor_name || "Doctor"},\n\n` +
            `Your doctor account login details:\n` +
            `Email: ${doctor.email}\n` +
            `Password: ${password}\n\n` +
            `Please log in on the app https://appointments.oneclinic.org/admin using these credentials.\n\n` +
            `Thank you.`,
        });
      } else {
        return NextResponse.json(
          {
            success: true,
            warning:
              "Password was updated, but this doctor has no mobile number — WhatsApp was not sent.",
          },
          { status: 200 },
        );
      }
    } catch (waErr: unknown) {
      console.error("Send credentials WhatsApp failed:", waErr);
      return NextResponse.json(
        {
          success: true,
          warning: "Password was updated, but WhatsApp delivery failed.",
        },
        { status: 200 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Credentials sent via WhatsApp",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("send-credentials-whatsapp:", error);
    return NextResponse.json(
      { error: "Internal server error", details: message },
      { status: 500 },
    );
  }
}
