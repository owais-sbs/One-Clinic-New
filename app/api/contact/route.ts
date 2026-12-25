import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { brand } from "@/lib/marketing/content";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  clinic: z.string().trim().max(160).optional().default(""),
  features: z.array(z.string().trim().min(1).max(100)).min(1, "Select at least one feature or topic"),
  message: z.string().trim().min(5).max(2000),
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
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill in your name, valid email, select at least one feature/subject, and enter a message." },
        { status: 400 },
      );
    }

    const { name, email, clinic, features, message, language } = parsed.data;
    const recipient = process.env.SMTP_NOTIFY_TO || process.env.DEMO_REQUEST_EMAIL || brand.email;
    const subjectLine = features.join(", ");

    const result = await sendEmail({
      to: recipient,
      replyTo: email,
      subject: `[One Clinic Contact] ${subjectLine}`,
      text: `Name: ${name}\nEmail: ${email}${clinic ? `\nClinic: ${clinic}` : ""}\nLanguage: ${language}\nInterested Features: ${subjectLine}\n\n${message}`,
      html: `
        <h2>New One Clinic Contact Message</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        ${clinic ? `<p><strong>Clinic:</strong> ${escapeHtml(clinic)}</p>` : ""}
        <p><strong>Language:</strong> ${escapeHtml(language)}</p>
        <p><strong>Selected Features / Subject:</strong> ${escapeHtml(subjectLine)}</p>
        <hr />
        <p style="white-space:pre-wrap;">${escapeHtml(message)}</p>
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
    return NextResponse.json({ error: "Unable to process your message right now." }, { status: 500 });
  }
}
