import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    const body = await request.json();
    const { customer_id, doctor_id, booking_id, rating, review_text } = body;

    if (!customer_id || !doctor_id || !rating) {
      return NextResponse.json(
        { error: "customer_id, doctor_id, and rating are required" },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    };

    const payload = {
      customer_id: parseInt(customer_id),
      doctor_id: parseInt(doctor_id),
      booking_id: booking_id ? parseInt(booking_id) : null,
      rating: parseInt(rating),
      review_text: review_text || null,
    };

    console.log("Creating review with payload:", payload);
    console.log("Using schema: doctor_booking_system");
    console.log("Supabase URL:", supabaseUrl);
    
    const res = await fetch(`${supabaseUrl}/rest/v1/patient_reviews`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    console.log("Response status:", res.status);
    
    if (!res.ok) {
      const err = await res.json();
      console.error("Supabase error details:", JSON.stringify(err, null, 2));
      
      // More helpful error messages
      let errorMessage = "Failed to create review";
      if (err.message?.includes("relation") && err.message?.includes("does not exist")) {
        errorMessage = "Database table not found. Please run the setup script.";
      } else if (err.message?.includes("permission denied") || err.message?.includes("policy")) {
        errorMessage = "Permission denied. Please run the RLS policy script.";
      } else if (err.message?.includes("foreign key")) {
        errorMessage = "Invalid customer or doctor ID.";
      }
      
      return NextResponse.json(
        { 
          error: errorMessage, 
          details: err,
          hint: "Check server console for detailed logs"
        },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json({ success: true, data: data[0] });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
