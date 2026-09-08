import { NextRequest, NextResponse } from "next/server";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
    };

    const url = `${supabaseUrl}/rest/v1/prescriptions?id=eq.${id}&select=*,bookings(*,customers(*),doctors(*))`;
    const response = await fetch(url, { headers });

    if (!response.ok) {
      const error = await response.json();
      console.error("Failed to fetch prescription:", error);
      return NextResponse.json(
        { error: "Failed to fetch prescription", details: error },
        { status: 500 },
      );
    }

    const prescriptions = await response.json();

    if (prescriptions.length === 0) {
      return NextResponse.json(
        { error: "Prescription not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      data: prescriptions[0],
    });
  } catch (error: any) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
      "Accept-Profile": "doctor_booking_system",
      "Content-Profile": "doctor_booking_system",
    };

    const url = `${supabaseUrl}/rest/v1/prescriptions?id=eq.${id}`;
    const response = await fetch(url, {
      method: "DELETE",
      headers,
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Failed to delete prescription:", error);
      return NextResponse.json(
        { error: "Failed to delete prescription", details: error },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Prescription deleted successfully",
    });
  } catch (error: any) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 },
    );
  }
}
