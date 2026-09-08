import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Supabase environment variables are not configured" },
        { status: 500 },
      );
    }

    const formData = await request.formData();
    const doctorId = formData.get("doctor_id");
    const file = formData.get("file");

    if (!doctorId || !file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "doctor_id and file are required" },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    const fileExt = file.name.split(".").pop() || "png";
    const objectPath = `doctor-signatures/doctor-${doctorId}-${Date.now()}.${fileExt}`;

    const { data, error } = await supabaseAdmin.storage
      .from("maternita")
      .upload(objectPath, buffer, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type || "image/png",
      });

    if (error) {
      console.error("Supabase storage upload error:", error);
      return NextResponse.json(
        { error: "Failed to upload signature", details: error.message },
        { status: 500 },
      );
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("maternita").getPublicUrl(data.path);

    // Update doctor's signature_path via REST API
    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
      "Prefer": "return=representation",
      "Accept-Profile": "doctor_booking_system",
      "Content-Profile": "doctor_booking_system",
    };

    const updateUrl = `${supabaseUrl}/rest/v1/doctors?id=eq.${doctorId}`;
    const updateResponse = await fetch(updateUrl, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ signature_path: publicUrl }),
    });

    if (!updateResponse.ok) {
      const updateError = await updateResponse.json();
      console.error("Failed to update doctor signature_path:", updateError);
      return NextResponse.json(
        {
          error: "Failed to save signature reference",
          details: updateError,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Signature uploaded successfully",
      url: publicUrl,
    });
  } catch (error: any) {
    console.error("Upload signature API error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 },
    );
  }
}

