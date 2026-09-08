import { NextRequest, NextResponse } from "next/server";
import { notifyWhatsAppText } from "@/lib/whatsapp-booking-notify";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customer_id, doctor_id, booking_id, review_url } = body;

    if (!customer_id || !doctor_id || !review_url) {
      return NextResponse.json(
        { error: "customer_id, doctor_id, and review_url are required" },
        { status: 400 }
      );
    }

    // Fetch customer and doctor details
    const headers = {
      apikey: supabaseAnonKey!,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
    };

    const [customerRes, doctorRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/customers?id=eq.${customer_id}&select=name,mobile`, { headers }),
      fetch(`${supabaseUrl}/rest/v1/doctors?id=eq.${doctor_id}&select=doctor_name`, { headers }),
    ]);

    if (!customerRes.ok || !doctorRes.ok) {
      return NextResponse.json({ error: "Failed to fetch customer or doctor details" }, { status: 500 });
    }

    const [customers, doctors] = await Promise.all([customerRes.json(), doctorRes.json()]);
    const customer = customers[0];
    const doctor = doctors[0];

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }
    if (!doctor) {
      return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
    }
    if (!customer.mobile) {
      return NextResponse.json({ error: "Customer has no mobile number" }, { status: 400 });
    }

    const message =
      `Hi ${customer.name || "there"},\n\n` +
      `Thank you for consulting with ${doctor.doctor_name}. 🙏\n\n` +
      `We would truly appreciate your feedback about your experience.\n` +
      `Please take a moment to share your review:\n` +
      `${review_url}\n\n` +
      `Your feedback helps us improve our online services.\n\n` +
      `Thank you!`;

    await notifyWhatsAppText({
      phone: customer.mobile,
      customerId: Number(customer_id),
      bookingId: booking_id ? Number(booking_id) : null,
      message,
    });

    return NextResponse.json({ success: true, message: "Review link sent via WhatsApp" });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
