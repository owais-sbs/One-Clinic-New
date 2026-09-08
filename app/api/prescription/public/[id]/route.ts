import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    const { id } = await params;
    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
    };

    const rxRes = await fetch(
      `${supabaseUrl}/rest/v1/prescriptions?id=eq.${encodeURIComponent(id)}&select=id,prescription_pdf_url`,
      { headers }
    );

    if (!rxRes.ok) {
      return NextResponse.json({ error: "Failed to load prescription" }, { status: 500 });
    }

    const rows = await rxRes.json();
    const pdfUrl = rows?.[0]?.prescription_pdf_url;
    if (!pdfUrl) {
      return NextResponse.json({ error: "Prescription PDF not found" }, { status: 404 });
    }

    const fileRes = await fetch(pdfUrl);
    if (!fileRes.ok) {
      return NextResponse.json({ error: "Failed to fetch prescription PDF" }, { status: 502 });
    }

    const bytes = await fileRes.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="prescription-${id}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal server error", details: error?.message || String(error) },
      { status: 500 }
    );
  }
}
