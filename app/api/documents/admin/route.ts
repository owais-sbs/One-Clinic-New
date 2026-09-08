import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const uploadedBy = searchParams.get("uploadedBy") || ""; // "Patient" | "Doctor" | ""

    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
    };

    // Fetch all non-deleted documents with customer info
    let docsUrl = `${supabaseUrl}/rest/v1/patient_documents?is_deleted=eq.false&order=uploaded_at.desc&select=*,customers(id,name,mobile)`;
    if (uploadedBy) {
      docsUrl += `&uploaded_by=eq.${uploadedBy}`;
    }

    const docsRes = await fetch(docsUrl, { headers });
    if (!docsRes.ok) {
      const err = await docsRes.json();
      return NextResponse.json({ error: "Failed to fetch documents", details: err }, { status: 500 });
    }

    const docs: any[] = await docsRes.json();

    if (docs.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    // Get unique customer IDs to fetch their latest booking's doctor
    const customerIds = [...new Set(docs.map((d) => d.customer_id))];

    // Fetch latest booking per customer to get doctor name
    const bookingsUrl =
      `${supabaseUrl}/rest/v1/bookings?customer_id=in.(${customerIds.join(",")})` +
      `&booking_status=not.eq.Cancelled&order=appointment_date.desc&select=customer_id,doctors(doctor_name)`;

    const bookingsRes = await fetch(bookingsUrl, { headers });
    const bookings: any[] = bookingsRes.ok ? await bookingsRes.json() : [];

    // Build a map: customer_id → doctor_name (from most recent booking)
    const doctorMap = new Map<number, string>();
    for (const b of bookings) {
      if (!doctorMap.has(b.customer_id) && b.doctors?.doctor_name) {
        doctorMap.set(b.customer_id, b.doctors.doctor_name);
      }
    }

    // Merge and apply search filter
    const merged = docs.map((doc) => ({
      id: doc.id,
      customer_id: doc.customer_id,
      patient_name: doc.customers?.name || "Unknown",
      patient_mobile: doc.customers?.mobile || "",
      doctor_name: doctorMap.get(doc.customer_id) || null,
      uploaded_by: doc.uploaded_by,
      file_name: doc.file_name,
      file_url: doc.file_url,
      file_type: doc.file_type,
      uploaded_at: doc.uploaded_at,
    }));

    const filtered = search
      ? merged.filter(
          (d) =>
            d.patient_name.toLowerCase().includes(search.toLowerCase()) ||
            (d.doctor_name || "").toLowerCase().includes(search.toLowerCase()) ||
            d.file_name.toLowerCase().includes(search.toLowerCase())
        )
      : merged;

    return NextResponse.json({ success: true, data: filtered });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal server error", details: error.message }, { status: 500 });
  }
}
