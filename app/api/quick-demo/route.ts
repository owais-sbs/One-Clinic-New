import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { brand } from "@/lib/marketing/content";

const quickDemoSchema = z.object({
  email: z.string().trim().email().max(200),
  source: z.enum(["hero", "cta"]).optional().default("hero"),
  language: z.enum(["en", "ar"]).optional().default("en"),
});

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = quickDemoSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid work email address." }, { status: 400 });
    }

    const { email, source, language } = parsed.data;
    const recipient = process.env.SMTP_NOTIFY_TO || process.env.DEMO_REQUEST_EMAIL || brand.email;

    const result = await sendEmail({
      to: recipient,
      replyTo: email,
      subject: `[One Clinic Quick Demo Lead] ${email}`,
      text: `New quick demo email submitted from ${source} bar.\n\nWork Email: ${email}\nLanguage: ${language}`,
      html: `
        <h2>New One Clinic Quick Demo Lead</h2>
        <p><strong>Work Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Source:</strong> ${escapeHtml(source)}</p>
        <p><strong>Language:</strong> ${escapeHtml(language)}</p>
      `,
    });

    if (!result.ok) {
      const errMsg = "error" in result ? result.error : "Unknown SMTP error";
      return NextResponse.json(
        { ok: false, error: `SMTP delivery failed: ${errMsg}` },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to process your request right now." }, { status: 500 });
  }
}
