import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const MAX_DOCS = 15;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
const ALLOWED_EXTS = ["jpg", "jpeg", "png", "pdf"];

export async function POST(request: NextRequest) {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    const formData = await request.formData();
    const customerId = formData.get("customer_id");
    const uploadedBy = formData.get("uploaded_by") as string | null; // "Doctor" | "Patient"
    const file = formData.get("file");

    if (!customerId || !uploadedBy || !file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "customer_id, uploaded_by, and file are required" },
        { status: 400 }
      );
    }

    if (!["Doctor", "Patient"].includes(uploadedBy)) {
      return NextResponse.json({ error: "uploaded_by must be Doctor or Patient" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "File size must not exceed 5 MB" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, JPEG, PNG, and PDF files are allowed" },
        { status: 400 }
      );
    }

    const fileExt = (file.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXTS.includes(fileExt)) {
      return NextResponse.json(
        { error: "Only JPG, JPEG, PNG, and PDF files are allowed" },
        { status: 400 }
      );
    }

    // Check current document count for this patient
    const headers: Record<string, string> = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
    };

    const countUrl = `${supabaseUrl}/rest/v1/patient_documents?customer_id=eq.${customerId}&is_deleted=eq.false&select=id`;
    const countRes = await fetch(countUrl, { headers: { ...headers, Prefer: "count=exact" } });
    const countHeader = countRes.headers.get("content-range");
    const currentCount = countHeader ? parseInt(countHeader.split("/")[1] || "0", 10) : 0;

    if (currentCount >= MAX_DOCS) {
      return NextResponse.json(
        { error: `Maximum ${MAX_DOCS} documents allowed per patient.` },
        { status: 400 }
      );
    }

    // Upload to Supabase Storage
    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);
    const objectPath = `patient-documents/${customerId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;

    const { data: storageData, error: storageError } = await supabaseAdmin.storage
      .from("maternita")
      .upload(objectPath, buffer, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (storageError) {
      return NextResponse.json(
        { error: "Failed to upload file", details: storageError.message },
        { status: 500 }
      );
    }

    const { data: { publicUrl } } = supabase.storage.from("maternita").getPublicUrl(storageData.path);

    // Insert record into patient_documents table
    const insertUrl = `${supabaseUrl}/rest/v1/patient_documents`;
    const insertRes = await fetch(insertUrl, {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        "Content-Profile": "doctor_booking_system",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        customer_id: parseInt(customerId as string, 10),
        uploaded_by: uploadedBy,
        file_name: file.name,
        file_url: publicUrl,
        file_type: fileExt,
        is_deleted: false,
      }),
    });

    if (!insertRes.ok) {
      const err = await insertRes.json();
      return NextResponse.json({ error: "Failed to save document record", details: err }, { status: 500 });
    }

    const [record] = await insertRes.json();
    return NextResponse.json({ success: true, data: record });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal server error", details: error.message }, { status: 500 });
  }
}
