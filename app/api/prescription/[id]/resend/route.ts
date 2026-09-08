import { NextRequest, NextResponse } from "next/server";
import { sendPrescriptionOnWhatsApp, type SendPrescriptionWhatsAppResult } from "@/lib/prescription-whatsapp";
import { sendEmail } from "@/lib/email";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function appBaseFromRequest(request: NextRequest): string {
  return (
    process.env.APP_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (() => {
      const proto = request.headers.get("x-forwarded-proto") || "http";
      const host =
        request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
      return `${proto}://${host}`;
    })()
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await context.params;
    const id = parseInt(idParam, 10);
    if (!Number.isFinite(id)) {
      return NextResponse.json({ success: false, error: "Invalid prescription id" }, { status: 400 });
    }

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ success: false, error: "Server configuration error" }, { status: 500 });
    }

    const readHeaders = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
    };

    const presRes = await fetch(
      `${supabaseUrl}/rest/v1/prescriptions?id=eq.${id}&select=id,booking_id,customer_id,prescription_pdf_url`,
      { headers: readHeaders }
    );
    if (!presRes.ok) {
      const err = await presRes.json().catch(() => ({}));
      return NextResponse.json(
        { success: false, error: "Failed to load prescription", details: err },
        { status: 500 }
      );
    }
    const presRows = await presRes.json();
    const row = presRows?.[0];
    if (!row) {
      return NextResponse.json({ success: false, error: "Prescription not found" }, { status: 404 });
    }
    if (!row.prescription_pdf_url) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No PDF is stored for this prescription. Open the prescription editor and save again to generate a PDF.",
        },
        { status: 400 }
      );
    }

    const custRes = await fetch(
      `${supabaseUrl}/rest/v1/customers?id=eq.${row.customer_id}&select=name,email,mobile`,
      { headers: readHeaders }
    );
    const custRows = custRes.ok ? await custRes.json() : [];
    const customer = custRows?.[0];

    const currentDateTime = new Date().toISOString();
    const appBaseUrl = appBaseFromRequest(request);

    const waResult = await sendPrescriptionOnWhatsApp({
      bookingId: Number(row.booking_id),
      customerId: Number(row.customer_id),
      pdfUrl: row.prescription_pdf_url,
      currentDateTime,
      prescriptionId: id,
      appBaseUrl,
    });

    if (waResult.ok) {
      return NextResponse.json({
        success: true,
        channel: "whatsapp" as const,
        message: "Prescription PDF sent to the patient via WhatsApp.",
      });
    }

    const waFail = waResult as Extract<SendPrescriptionWhatsAppResult, { ok: false }>;

    const email = customer?.email?.trim();
    if (email) {
      const pdfFetch = await fetch(row.prescription_pdf_url);
      if (pdfFetch.ok) {
        const buf = Buffer.from(await pdfFetch.arrayBuffer());
        const namePart = customer?.name ? ` (${customer.name})` : "";
        const mailResult = await sendEmail({
          to: email,
          subject: "Your prescription",
          text: `Please find your prescription PDF attached.${namePart}\n\nIf you did not expect this message, you can ignore it.`,
          attachments: [{ filename: `prescription-${id}.pdf`, content: buf }],
        });
        if (mailResult.ok) {
          return NextResponse.json({
            success: true,
            channel: "email" as const,
            message:
              "WhatsApp could not deliver; the prescription PDF was sent to the patient’s email instead.",
          });
        }
        return NextResponse.json(
          {
            success: false,
            error: `WhatsApp failed (${waFail.reason}). Email failed: ${mailResult.ok === false ? mailResult.error : ""}`,
            whatsappReason: waFail.reason,
          },
          { status: 502 }
        );
      }
    }

    const human =
      waFail.reason === "whatsapp_disabled"
        ? "WhatsApp is not enabled in admin settings."
        : waFail.reason === "no_mobile"
          ? "Patient has no mobile number on file."
          : waFail.reason === "invalid_phone"
            ? "Patient phone number could not be used for WhatsApp."
            : waFail.reason === "delivery_failed"
              ? `WhatsApp delivery failed.${waFail.detail ? ` ${waFail.detail}` : ""}`
              : waFail.reason === "missing_config"
                ? "Server is missing Supabase configuration."
                : "Could not send prescription.";

    return NextResponse.json(
      {
        success: false,
        error: email
          ? `${human} Could not download the PDF for email (check storage URL).`
          : `${human} Add a patient email address to allow sending the PDF by email when WhatsApp is unavailable.`,
        whatsappReason: waFail.reason,
      },
      { status: 400 }
    );
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Internal error";
    console.error("prescription resend:", e);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
