import { NextRequest, NextResponse } from "next/server";
import { notifyWhatsAppText } from "@/lib/whatsapp-booking-notify";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customer_id, documents_url } = body;

    if (!customer_id || !documents_url) {
      return NextResponse.json(
        { error: "customer_id and documents_url are required" },
        { status: 400 }
      );
    }

    // Fetch customer phone
    const headers = {
      apikey: supabaseAnonKey!,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
    };
    const res = await fetch(
      `${supabaseUrl}/rest/v1/customers?id=eq.${customer_id}&select=name,mobile`,
      { headers }
    );
    if (!res.ok) {
      return NextResponse.json({ error: "Failed to fetch customer" }, { status: 500 });
    }
    const rows = await res.json();
    const customer = rows[0];
    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }
    if (!customer.mobile) {
      return NextResponse.json(
        { error: "Customer has no mobile number" },
        { status: 400 }
      );
    }

    const message =
      `Hi ${customer.name || "there"},\n\n` +
      `Please use the link below to upload your medical documents:\n` +
      `${documents_url}\n\n` +
      `You can upload JPG, PNG, or PDF files (max 5 MB each, up to 15 files).\n\n` +
      `Thank you.`;

    await notifyWhatsAppText({
      phone: customer.mobile,
      customerId: Number(customer_id),
      bookingId: null,
      message,
    });

    return NextResponse.json({ success: true, message: "Document link sent via WhatsApp" });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
