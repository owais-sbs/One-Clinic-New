import nodemailer from "nodemailer";

type SendEmailResult =
  | { ok: true }
  | { ok: false; error: string };

export async function sendEmail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  attachments?: {
    filename: string;
    content: Buffer;
    cid?: string;
    contentType?: string;
    contentDisposition?: "inline" | "attachment";
  }[];
}): Promise<SendEmailResult> {
  try {
    const host = process.env.SMTP_HOST;
    const portRaw = process.env.SMTP_PORT;
    const user = process.env.SMTP_USER;
    const passRaw = process.env.SMTP_PASS;
    const pass = passRaw ? passRaw.replace(/\s+/g, "") : "";
    const from = process.env.SMTP_FROM?.trim();

    if (!host || !portRaw || !user || !passRaw || !from) {
      return {
        ok: false,
        error: "Missing SMTP env vars: SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM",
      };
    }

    const port = Number(portRaw);
    if (!Number.isFinite(port)) return { ok: false, error: "Invalid SMTP_PORT" };

    // port 465 = implicit TLS (secure:true), port 587 = STARTTLS (secure:false)
    const secure = port === 465;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 20_000,
      tls: {
        rejectUnauthorized: true,
      },
    });

    await transporter.sendMail({
      from: from.includes("<") ? from : `"One Clinic" <${from}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      replyTo: options.replyTo,
      attachments: options.attachments,
    });

    return { ok: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : typeof error === "string" ? error : "Unknown email error";
    console.error("[sendEmail] SMTP error:", message);
    return { ok: false, error: message };
  }
}
