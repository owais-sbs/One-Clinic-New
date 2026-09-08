import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { booking_id, payment_status, amount, currency } = body;

    if (!booking_id) {
      return NextResponse.json(
        { error: "Missing booking_id" },
        { status: 400 }
      );
    }

    const headers = {
      apikey: supabaseAnonKey!,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      "Accept-Profile": "doctor_booking_system",
      "Content-Profile": "doctor_booking_system",
    };

    // 1. Update bookings table
    const bookingUrl = `${supabaseUrl}/rest/v1/bookings?id=eq.${booking_id}`;
    const bookingRes = await fetch(bookingUrl, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        payment_status: payment_status || null,
        updated_at: new Date().toISOString(),
      }),
    });

    if (!bookingRes.ok) {
      const errText = await bookingRes.text();
      console.error("Failed to update booking status:", errText);
      return NextResponse.json(
        { error: "Failed to update booking payment status", details: errText },
        { status: 500 }
      );
    }

    // 2. Check if a payment record already exists in the payments table
    const checkPaymentUrl = `${supabaseUrl}/rest/v1/payments?booking_id=eq.${booking_id}&select=id`;
    const checkRes = await fetch(checkPaymentUrl, { headers });
    const existingPayments = checkRes.ok ? await checkRes.json() : [];

    const currentDateTime = new Date().toISOString();

    if (existingPayments.length > 0) {
      // 3a. Update existing payment record
      const paymentId = existingPayments[0].id;
      const paymentUrl = `${supabaseUrl}/rest/v1/payments?id=eq.${paymentId}`;
      const paymentRes = await fetch(paymentUrl, {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          amount: amount !== undefined && amount !== null ? parseFloat(amount) : 0,
          payment_status: payment_status || "Paid",
          payment_date: currentDateTime,
        }),
      });
      if (!paymentRes.ok) {
        const errText = await paymentRes.text();
        console.error("Failed to update payment record:", errText);
      }
    } else {
      // 3b. Create a new payment record
      const paymentUrl = `${supabaseUrl}/rest/v1/payments`;
      const paymentRes = await fetch(paymentUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          booking_id: parseInt(booking_id),
          amount: amount !== undefined && amount !== null ? parseFloat(amount) : 0,
          currency: currency || "INR",
          payment_status: payment_status || "Paid",
          payment_gateway: "Manual",
          payment_date: currentDateTime,
          created_at: currentDateTime,
        }),
      });
      if (!paymentRes.ok) {
        const errText = await paymentRes.text();
        console.error("Failed to insert payment record:", errText);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Booking payment details updated successfully",
    });
  } catch (error: any) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
