import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const baseHeaders: Record<string, string> = {
  apikey: supabaseAnonKey!,
  Authorization: `Bearer ${supabaseAnonKey}`,
  "Accept-Profile": "doctor_booking_system",
};

export async function GET(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("date_from") || "";
    const dateTo   = searchParams.get("date_to")   || "";
    const doctorId = searchParams.get("doctor_id") || "";

    // ── 1. Fetch all completed/paid bookings with doctor + service info ──────
    const bookingParams = new URLSearchParams();
    bookingParams.set(
      "select",
      "id,booking_reference,customer_id,doctor_id,service_id,appointment_date,payment_status,booking_status,created_at,customers(id,name,mobile),doctors(id,doctor_name,specialization),services(id,service_name)"
    );
    bookingParams.set("booking_status", "neq.Cancelled");
    bookingParams.set("order", "appointment_date.desc");

    if (doctorId) {
      bookingParams.set("doctor_id", `eq.${doctorId}`);
    }
    if (dateFrom && dateTo) {
      bookingParams.set("appointment_date", `gte.${dateFrom}`);
      bookingParams.set("appointment_date", `lte.${dateTo}`);
      // PostgREST doesn't support two filters on same column via params — use `and`
      bookingParams.delete("appointment_date");
      bookingParams.set("and", `(appointment_date.gte.${dateFrom},appointment_date.lte.${dateTo})`);
    } else if (dateFrom) {
      bookingParams.set("appointment_date", `gte.${dateFrom}`);
    } else if (dateTo) {
      bookingParams.set("appointment_date", `lte.${dateTo}`);
    }

    const bookingsRes = await fetch(
      `${supabaseUrl}/rest/v1/bookings?${bookingParams.toString()}`,
      { headers: baseHeaders }
    );

    if (!bookingsRes.ok) {
      const err = await bookingsRes.json();
      return NextResponse.json({ error: "Failed to fetch bookings", details: err }, { status: 500 });
    }

    const bookings: any[] = await bookingsRes.json();

    if (bookings.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    // ── 2. Fetch payment amounts for these bookings ──────────────────────────
    const bookingIds = bookings.map((b) => b.id);
    const paymentsRes = await fetch(
      `${supabaseUrl}/rest/v1/payments?booking_id=in.(${bookingIds.join(",")})&select=booking_id,amount,currency,payment_status&order=created_at.desc`,
      { headers: baseHeaders }
    );

    const paymentsRaw: any[] = paymentsRes.ok ? await paymentsRes.json() : [];

    // Latest payment per booking (first-wins because ordered desc)
    const paymentMap = new Map<number, { amount: number; currency: string }>();
    for (const p of paymentsRaw) {
      if (!paymentMap.has(p.booking_id)) {
        paymentMap.set(p.booking_id, {
          amount: Number(p.amount || 0),
          currency: p.currency || "INR",
        });
      }
    }

    // ── 3. Merge and resolve amount ──────────────────────────────────────────
    // For Free bookings amount = 0; for Paid bookings use payments table;
    // for Cash/UPI/NEFT use doctor_services fee as fallback if payments table is empty.
    const PAID_STATUSES = ["paid", "cash", "upi", "neft"];
    const FREE_STATUSES = ["free"];

    // Fetch doctor_services fees as fallback
    const uniqueDoctorServicePairs = [
      ...new Map(
        bookings.map((b) => [`${b.doctor_id}-${b.service_id}`, { doctor_id: b.doctor_id, service_id: b.service_id }])
      ).values(),
    ];

    const feeMap = new Map<string, number>(); // key: `${doctor_id}-${service_id}`
    if (uniqueDoctorServicePairs.length > 0) {
      const dsIds = uniqueDoctorServicePairs
        .map((p) => `(doctor_id.eq.${p.doctor_id},service_id.eq.${p.service_id})`)
        .join(",");
      const dsRes = await fetch(
        `${supabaseUrl}/rest/v1/doctor_services?or=(${dsIds})&select=doctor_id,service_id,fee`,
        { headers: baseHeaders }
      );
      const dsRows: any[] = dsRes.ok ? await dsRes.json() : [];
      for (const ds of dsRows) {
        feeMap.set(`${ds.doctor_id}-${ds.service_id}`, Number(ds.fee || 0));
      }
    }

    // ── 4. Build flat rows ───────────────────────────────────────────────────
    const rows = bookings.map((b) => {
      const statusLower = (b.payment_status || "").toLowerCase();
      const isFree = FREE_STATUSES.includes(statusLower);
      const isPaid = PAID_STATUSES.includes(statusLower);

      let amount = 0;
      if (!isFree) {
        const fromPayments = paymentMap.get(b.id)?.amount;
        if (fromPayments != null && fromPayments > 0) {
          amount = fromPayments;
        } else if (isPaid) {
          // Fallback to doctor_services fee
          amount = feeMap.get(`${b.doctor_id}-${b.service_id}`) || 0;
        }
      }

      const currency = paymentMap.get(b.id)?.currency || "INR";

      return {
        booking_id:        b.id,
        booking_reference: b.booking_reference,
        appointment_date:  b.appointment_date,
        doctor_id:         b.doctor_id,
        doctor_name:       b.doctors?.doctor_name || "N/A",
        specialization:    b.doctors?.specialization || "",
        patient_name:      b.customers?.name || "N/A",
        patient_mobile:    b.customers?.mobile || "",
        service_name:      b.services?.service_name || "N/A",
        payment_status:    b.payment_status || "N/A",
        booking_status:    b.booking_status || "N/A",
        amount,
        currency,
      };
    });

    return NextResponse.json({ success: true, data: rows });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal server error", details: error.message }, { status: 500 });
  }
}
