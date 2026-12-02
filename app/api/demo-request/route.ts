import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { brand } from "@/lib/marketing/content";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(30)
    .regex(/^[+\d][\d\s()-]{5,}$/),
  clinic: z.string().trim().min(2).max(160),
  size: z.enum(["1", "2-5", "6-15", "16+"]),
  country: z.string().trim().max(80).optional().default(""),
  message: z.string().trim().max(1500).optional().default(""),
  // Honeypot: real users never fill this in.
  website: z.string().optional().default(""),
});

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Please check the form and try again." }, { status: 400 });
  }

  const data = parsed.data;

  // Bots get a silent success.
  if (data.website) return NextResponse.json({ success: true });

  const rows: [string, string][] = [
    ["Name", data.name],
    ["Email", data.email],
    ["Phone", data.phone],
    ["Clinic", data.clinic],
    ["Doctors", data.size],
    ["Country", data.country || "—"],
    ["Message", data.message || "—"],
  ];

  const text = ["New One Clinic demo request", "", ...rows.map(([k, v]) => `${k}: ${v}`)].join("\n");
  const html = `<h2>New One Clinic demo request</h2><table cellpadding="6">${rows
    .map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>`;

  const result = await sendEmail({
    to: brand.email,
    subject: `Demo request — ${data.clinic}`,
    text,
    html,
  });

  if (!result.ok) {
    console.error("[demo-request] email failed:", "error" in result ? result.error : "unknown");
    // In local development SMTP is usually not configured; log the lead so the flow can still be tested.
    if (process.env.NODE_ENV !== "production") {
      console.log("[demo-request] (dev) lead:\n" + text);
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ success: false, error: "Unable to send your request right now." }, { status: 502 });
  }

  return NextResponse.json({ success: true });
}
