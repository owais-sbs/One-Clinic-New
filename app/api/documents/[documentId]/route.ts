import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    const { documentId } = await params;
    if (!documentId) {
      return NextResponse.json({ error: "documentId is required" }, { status: 400 });
    }

    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
      "Accept-Profile": "doctor_booking_system",
      "Content-Profile": "doctor_booking_system",
      Prefer: "return=representation",
    };

    const url = `${supabaseUrl}/rest/v1/patient_documents?id=eq.${documentId}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ is_deleted: true }),
    });

    if (!res.ok) {
      const err = await res.json();
      return NextResponse.json({ error: "Failed to delete document", details: err }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal server error", details: error.message }, { status: 500 });
  }
}
