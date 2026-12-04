import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { brand } from "@/lib/marketing/content";
import { getCountries, type CountryCode as Country } from "libphonenumber-js/min";
import { logoEmailAttachment, socialEmailAttachments } from "@/lib/email-assets";

const countries = new Set<string>(getCountries());
const countrySchema = z.string().trim().length(2).refine((value) => countries.has(value), "Invalid country");

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(30)
    .regex(/^[+\d][\d\s()-]{5,}$/),
  phoneCountry: countrySchema,
  clinic: z.string().trim().min(2).max(160),
  size: z.enum(["1", "2-5", "6-15", "16+"]),
  country: countrySchema,
  branches: z.enum(["1", "2-3", "4-10", "11+"]),
  software: z.string().trim().max(160).optional().default(""),
  requirements: z.array(z.enum([
    "appointments",
    "patient-records",
    "billing",
    "whatsapp",
    "video",
    "prescriptions",
    "multi-branch",
    "reports",
  ])).max(8).optional().default([]),
  message: z.string().trim().max(1500).optional().default(""),
  language: z.enum(["en", "ar"]).optional().default("en"),
  // Honeypot: real users never fill this in.
  website: z.string().optional().default(""),
});

type EmailRow = { label: string; value: string };

/** Very small in-memory throttle so the public form can't be used to spam the clinic inbox. */
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const recentSubmissions = new Map<string, number[]>();

function isRateLimited(key: string) {
  const now = Date.now();
  const recent = (recentSubmissions.get(key) ?? []).filter((at) => now - at < RATE_WINDOW_MS);
  recent.push(now);
  recentSubmissions.set(key, recent);
  if (recentSubmissions.size > 5000) {
    for (const [ip, times] of recentSubmissions) {
      if (!times.some((at) => now - at < RATE_WINDOW_MS)) recentSubmissions.delete(ip);
    }
  }
  return recent.length > RATE_MAX;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDoctorCount(value: z.infer<typeof schema>["size"], language: "en" | "ar" = "en") {
  const labels = language === "ar"
    ? {
        "1": "طبيب واحد",
        "2-5": "طبيبان إلى 5 أطباء",
        "6-15": "6 إلى 15 طبيبًا",
        "16+": "16 طبيبًا أو أكثر",
      }
    : {
        "1": "1 doctor",
        "2-5": "2–5 doctors",
        "6-15": "6–15 doctors",
        "16+": "16+ doctors",
      };
  return labels[value];
}

function formatBranchCount(value: z.infer<typeof schema>["branches"], language: "en" | "ar" = "en") {
  const labels = language === "ar"
    ? { "1": "فرع واحد", "2-3": "2–3 فروع", "4-10": "4–10 فروع", "11+": "11 فرعًا أو أكثر" }
    : { "1": "1 branch", "2-3": "2–3 branches", "4-10": "4–10 branches", "11+": "11+ branches" };
  return labels[value];
}

function formatCountry(value: string, language: "en" | "ar" = "en") {
  return new Intl.DisplayNames([language], { type: "region" }).of(value as Country) || value;
}

function formatRequirements(values: z.infer<typeof schema>["requirements"], language: "en" | "ar" = "en") {
  const labels = language === "ar"
    ? {
        appointments: "جدولة المواعيد",
        "patient-records": "سجلات المرضى",
        billing: "الفوترة والمدفوعات",
        whatsapp: "تذكيرات واتساب",
        video: "الاستشارات المرئية",
        prescriptions: "الوصفات الرقمية",
        "multi-branch": "إدارة الفروع المتعددة",
        reports: "التقارير والتحليلات",
      }
    : {
        appointments: "Appointment scheduling",
        "patient-records": "Patient records",
        billing: "Billing & payments",
        whatsapp: "WhatsApp reminders",
        video: "Video consultations",
        prescriptions: "Digital prescriptions",
        "multi-branch": "Multi-branch management",
        reports: "Reports & analytics",
      };
  return values.map((value) => labels[value]).join(", ");
}

function formatTimestamp(date: Date) {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(date);
  return `${formatted} UTC`;
}

function renderEmail(options: {
  language: "en" | "ar";
  preheader: string;
  eyebrow: string;
  title: string;
  greeting: string;
  intro: string;
  rows: EmailRow[];
  footer: string;
  replyHref?: string;
  replyLabel?: string;
  showContact?: boolean;
}) {
  const { language, rows } = options;
  const direction = language === "ar" ? "rtl" : "ltr";
  const rowHtml = rows
    .map(
      ({ label, value }) => `
        <tr>
          <td class="email-detail-label" width="38%" style="padding:12px 14px;border-bottom:1px solid #e8ece8;color:#66736c;font-size:13px;line-height:1.5;vertical-align:top;white-space:normal;">${escapeHtml(label)}</td>
          <td class="email-detail-value" dir="auto" style="padding:12px 14px;border-bottom:1px solid #e8ece8;color:#17221c;font-size:13px;line-height:1.6;vertical-align:top;overflow-wrap:anywhere;word-break:break-word;white-space:pre-wrap;">${escapeHtml(value || "—")}</td>
        </tr>`,
    )
    .join("");
  const replyButton = options.replyHref && options.replyLabel
    ? `<tr><td style="padding:24px 0 0;">
         <a class="email-reply" href="${escapeHtml(options.replyHref)}" style="display:inline-block;padding:12px 18px;border-radius:8px;background:#24684f;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;">${escapeHtml(options.replyLabel)}</a>
       </td></tr>`
    : "";
  const eyebrowStyle = direction === "rtl"
    ? "margin:0 0 10px;color:#24684f;font-size:12px;font-weight:700;"
    : "margin:0 0 10px;color:#24684f;font-size:11px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;";
  const contactBlock = options.showContact ? `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:26px;border:1px solid #dfe8e1;border-radius:10px;background:#f7faf7;border-spacing:0;">
      <tr><td class="email-contact" style="padding:20px 22px;">
        <p style="margin:0 0 12px;color:#17221c;font-size:14px;font-weight:700;">${language === "ar" ? "تواصل معنا مباشرة" : "Contact us directly"}</p>
        <p style="margin:0 0 7px;color:#58665d;font-size:13px;line-height:1.6;">
          ${language === "ar" ? "البريد الإلكتروني:" : "Email:"}
          <a class="email-contact-link" href="mailto:${escapeHtml(brand.email)}" dir="ltr" style="color:#24684f;font-weight:600;text-decoration:none;">${escapeHtml(brand.email)}</a>
        </p>
        <p style="margin:0;color:#58665d;font-size:13px;line-height:1.6;">
          ${language === "ar" ? "الهاتف:" : "Phone:"}
          <a href="${escapeHtml(brand.phoneHref)}" dir="ltr" style="color:#24684f;font-weight:600;text-decoration:none;">${escapeHtml(brand.phone)}</a>
        </p>
      </td></tr>
    </table>
    <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin-top:24px;">
      <tr><td colspan="3" style="padding:0 0 10px;color:#78837b;font-size:11px;text-align:center;">${language === "ar" ? "تابع وان كلينك" : "Follow One Clinic"}</td></tr>
      <tr>
        <td style="padding:0 6px;"><a href="${escapeHtml(brand.social.linkedin)}" target="_blank" style="text-decoration:none;"><img src="cid:one-clinic-linkedin" width="32" height="32" alt="LinkedIn" style="display:block;width:32px;height:32px;border:0;border-radius:50%;"></a></td>
        <td style="padding:0 6px;"><a href="${escapeHtml(brand.social.facebook)}" target="_blank" style="text-decoration:none;"><img src="cid:one-clinic-facebook" width="32" height="32" alt="Facebook" style="display:block;width:32px;height:32px;border:0;border-radius:50%;"></a></td>
        <td style="padding:0 6px;"><a href="${escapeHtml(brand.social.instagram)}" target="_blank" style="text-decoration:none;"><img src="cid:one-clinic-instagram" width="32" height="32" alt="Instagram" style="display:block;width:32px;height:32px;border:0;border-radius:50%;"></a></td>
      </tr>
    </table>` : "";

  return `<!doctype html>
<html lang="${language}" dir="${direction}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <style>
      @media only screen and (max-width:640px) {
        .email-shell { padding:16px 8px !important; }
        .email-card { width:100% !important; max-width:100% !important; }
        .email-header { padding:18px 16px !important; }
        .email-company { display:block !important; margin:6px 0 0 44px !important; }
        [dir="rtl"] .email-company { margin:6px 44px 0 0 !important; }
        .email-body { padding:24px 16px !important; }
        .email-title { font-size:23px !important; line-height:1.3 !important; }
        .email-intro { font-size:14px !important; line-height:1.65 !important; }
        .email-details { table-layout:fixed !important; }
        .email-details td { display:block !important; width:100% !important; box-sizing:border-box !important; white-space:normal !important; }
        .email-detail-label { padding:11px 12px 3px !important; border-bottom:0 !important; font-weight:700 !important; }
        .email-detail-value { padding:3px 12px 12px !important; }
        .email-contact { padding:18px 16px !important; }
        .email-contact-link { display:inline-block !important; max-width:100% !important; overflow-wrap:anywhere !important; word-break:break-word !important; }
        .email-reply { display:block !important; text-align:center !important; }
        .email-footer { padding:16px !important; }
        .email-bottom { font-size:10px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:#f4f6f3;font-family:Arial,Helvetica,sans-serif;color:#17221c;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(options.preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:#f4f6f3;">
      <tr><td class="email-shell" align="center" style="padding:32px 16px;">
        <table class="email-card" role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:640px;background:#ffffff;border:1px solid #e4e9e4;border-radius:14px;overflow:hidden;">
          <tr>
            <td class="email-header" style="padding:22px 30px;border-bottom:1px solid #e8ece8;">
              <img src="cid:one-clinic-logo" width="34" height="34" alt="One Clinic" style="display:inline-block;width:34px;height:34px;border:0;vertical-align:middle;">
              <span style="margin-${direction === "rtl" ? "right" : "left"}:10px;color:#17221c;font-weight:700;font-size:17px;vertical-align:middle;">One Clinic</span>
              <span class="email-company" style="margin-${direction === "rtl" ? "right" : "left"}:10px;color:#78837b;font-size:11px;vertical-align:middle;">by OnePath Solutions</span>
            </td>
          </tr>
          <tr><td class="email-body" dir="${direction}" style="padding:30px;text-align:${direction === "rtl" ? "right" : "left"};">
            <p style="${eyebrowStyle}">${escapeHtml(options.eyebrow)}</p>
            <h1 class="email-title" style="margin:0 0 16px;color:#17221c;font-size:26px;line-height:1.25;font-weight:700;">${escapeHtml(options.title)}</h1>
            <p style="margin:0 0 8px;color:#26332b;font-size:15px;line-height:1.7;">${escapeHtml(options.greeting)}</p>
            <p class="email-intro" style="margin:0;color:#58665d;font-size:14px;line-height:1.75;">${escapeHtml(options.intro)}</p>
            ${rows.length ? `
              <table class="email-details" role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;table-layout:fixed;margin-top:24px;border:1px solid #e8ece8;border-radius:10px;border-spacing:0;overflow:hidden;">
                ${rowHtml}
              </table>` : ""}
            <table role="presentation" cellspacing="0" cellpadding="0" border="0">${replyButton}</table>
            ${contactBlock}
          </td></tr>
          <tr>
            <td class="email-footer" dir="${direction}" style="padding:18px 30px;background:#f8faf8;border-top:1px solid #e8ece8;color:#78837b;font-size:12px;line-height:1.6;text-align:${direction === "rtl" ? "right" : "left"};">
              ${escapeHtml(options.footer)}
            </td>
          </tr>
        </table>
        <p class="email-bottom" style="margin:18px 0 0;color:#98a199;font-size:11px;line-height:1.5;text-align:center;">One Clinic · Clinic management software</p>
      </td></tr>
    </table>
  </body>
</html>`;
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

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { success: false, error: "Too many requests. Please try again in a few minutes." },
      { status: 429 },
    );
  }

  const rows: EmailRow[] = [
    { label: "Full name", value: data.name },
    { label: "Work email", value: data.email },
    { label: "Phone", value: data.phone },
    { label: "Clinic name", value: data.clinic },
    { label: "Country", value: formatCountry(data.country) },
    { label: "Number of doctors", value: formatDoctorCount(data.size) },
    { label: "Number of branches", value: formatBranchCount(data.branches) },
    { label: "Current clinic software", value: data.software || "Not provided" },
    { label: "Clinic requirements", value: formatRequirements(data.requirements) || "Not provided" },
    { label: "Additional notes", value: data.message || "—" },
    { label: "Submitted", value: formatTimestamp(new Date()) },
  ];

  const recipient = process.env.SMTP_NOTIFY_TO?.trim() || brand.email;
  const safeClinicName = data.clinic.replace(/[\r\n]+/g, " ").trim();
  const adminText = [
    "New One Clinic demo request",
    "",
    ...rows.map(({ label, value }) => `${label}: ${value}`),
    "",
    `Reply directly to ${data.name} at ${data.email}.`,
  ].join("\n");
  const adminHtml = renderEmail({
    language: "en",
    preheader: `New demo request from ${data.clinic}`,
    eyebrow: "New demo request",
    title: "A clinic wants to meet One Clinic",
    greeting: "A new product demo request has been submitted.",
    intro: "Review the clinic details below and reply to the requester to arrange a walkthrough.",
    rows,
    footer: "This notification was sent from the One Clinic demo request form.",
    replyHref: `mailto:${encodeURIComponent(data.email)}`,
    replyLabel: `Reply to ${data.name}`,
  });

  const adminResult = await sendEmail({
    to: recipient,
    replyTo: data.email,
    subject: `Demo request — ${safeClinicName}`,
    text: adminText,
    html: adminHtml,
    attachments: [logoEmailAttachment],
  });

  if (!adminResult.ok) {
    console.error("[demo-request] notification email failed:", "error" in adminResult ? adminResult.error : "unknown");
    // Keep local form development usable without pretending production delivery succeeded.
    if (process.env.NODE_ENV !== "production") {
      console.log("[demo-request] (dev) lead:\n" + adminText);
      return NextResponse.json({ success: true, confirmationSent: false });
    }
    return NextResponse.json({ success: false, error: "Unable to deliver your request right now." }, { status: 502 });
  }

  const confirmation = data.language === "ar"
    ? {
        subject: "شكرًا لتواصلك مع وان كلينك",
        eyebrow: "تم استلام طلبك",
        title: "شكرًا لاهتمامك بوان كلينك",
        greeting: `مرحبًا ${data.name}،`,
        intro: "شكرًا لتواصلك معنا. استلم فريقنا طلبك لعرض توضيحي مخصص لإدارة عيادتك، وسنراجع التفاصيل ونتواصل معك قريبًا.",
        footer: "يسعد فريق وان كلينك بمساعدتك. يمكنك التواصل معنا باستخدام بيانات الاتصال أعلاه.",
      }
    : {
        subject: "Thanks for reaching out to One Clinic",
        eyebrow: "We received your request",
        title: "Thanks for getting in touch",
        greeting: `Hi ${data.name},`,
        intro: "Thanks for reaching out to One Clinic. We’ve received your request for a personalized product demo. Our team will review your details and get back to you shortly.",
        footer: "The One Clinic team is happy to help. You can reach us using the contact details above.",
      };
  const senderReplyTo = process.env.SMTP_REPLY_TO?.trim() || brand.email;
  const confirmationText = [
    confirmation.greeting,
    "",
    confirmation.intro,
    "",
    `${data.language === "ar" ? "البريد الإلكتروني" : "Email"}: ${brand.email}`,
    `${data.language === "ar" ? "الهاتف" : "Phone"}: ${brand.phone}`,
    `LinkedIn: ${brand.social.linkedin}`,
    `Facebook: ${brand.social.facebook}`,
    `Instagram: ${brand.social.instagram}`,
    "",
    confirmation.footer,
    "",
    "One Clinic by OnePath Solutions",
  ].join("\n");
  const confirmationHtml = renderEmail({
    language: data.language,
    preheader: confirmation.intro,
    eyebrow: confirmation.eyebrow,
    title: confirmation.title,
    greeting: confirmation.greeting,
    intro: confirmation.intro,
    rows: [
      { label: data.language === "ar" ? "اسم العيادة" : "Clinic name", value: data.clinic },
      { label: data.language === "ar" ? "الدولة" : "Country", value: formatCountry(data.country, data.language) },
      {
        label: data.language === "ar" ? "عدد الأطباء" : "Number of doctors",
        value: formatDoctorCount(data.size, data.language),
      },
      {
        label: data.language === "ar" ? "عدد الفروع" : "Number of branches",
        value: formatBranchCount(data.branches, data.language),
      },
      {
        label: data.language === "ar" ? "البرنامج الحالي للعيادة" : "Current clinic software",
        value: data.software || (data.language === "ar" ? "لم يُحدد" : "Not specified"),
      },
      {
        label: data.language === "ar" ? "متطلبات العيادة" : "Clinic requirements",
        value: formatRequirements(data.requirements, data.language) || (data.language === "ar" ? "لم تُحدد" : "Not specified"),
      },
    ],
    footer: confirmation.footer,
    showContact: true,
  });

  const confirmationResult = await sendEmail({
    to: data.email,
    replyTo: senderReplyTo,
    subject: confirmation.subject,
    text: confirmationText,
    html: confirmationHtml,
    attachments: [logoEmailAttachment, ...socialEmailAttachments],
  });

  if (!confirmationResult.ok) {
    console.error("[demo-request] sender confirmation failed:", "error" in confirmationResult ? confirmationResult.error : "unknown");
    return NextResponse.json({ success: true, confirmationSent: false });
  }

  return NextResponse.json({ success: true, confirmationSent: true });
}
