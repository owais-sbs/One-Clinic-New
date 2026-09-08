import { NextRequest, NextResponse } from "next/server";
import { provisionZoomUserForDoctorEmail } from "@/lib/zoom";
import { sendZoomMailEmail } from "@/lib/zoom-mail";
import { sendEmail } from "@/lib/email";

function buildSmtpInstructionsText(params: {
  doctorName: string;
  email: string;
  outcome: "created" | "recreated" | "already_active";
  zoomLinks: string[];
}): string {
  const { doctorName, email, outcome, zoomLinks } = params;
  const lines = [
    `Hi ${doctorName},`,
    "",
    `Your Zoom account email is: ${email}`,
    "",
    "Sign in at: https://zoom.us/signin",
    "If you have not set a password yet, use “Forgot password” on that page with the email above.",
    "",
  ];
  if (outcome === "already_active") {
    lines.splice(
      3,
      0,
      "Your Zoom user is already active on this account.",
      "",
    );
  } else if (outcome === "created" || outcome === "recreated") {
    lines.splice(
      3,
      0,
      outcome === "created"
        ? "We just created your Zoom user on the clinic account."
        : "We refreshed your Zoom invitation on the clinic account.",
      "",
    );
  }
  if (zoomLinks.length > 0) {
    lines.push("Links from Zoom (if any):", ...zoomLinks.map((u) => `  ${u}`), "");
  }
  lines.push("— OneClinic Hospital");
  return lines.join("\n");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = (body?.email || "").trim();
    const doctorName = (body?.doctor_name || body?.full_name || "").trim() || "Doctor";

    if (!email) {
      return NextResponse.json({ ok: false, error: "email is required" }, { status: 400 });
    }

    const result = await provisionZoomUserForDoctorEmail({ email, doctorName });

    if (result.ok === false) {
      return NextResponse.json(
        {
          ok: false,
          error: result.error,
          status: result.status,
        },
        { status: 502 },
      );
    }

    const outcome = result.outcome;

    const hints =
      outcome === "already_active"
        ? {
            zoom_links: [] as string[],
            note:
              "Your Zoom account is already active. If you cannot sign in, use https://zoom.us/signin → Forgot password.",
          }
        : result.invite_hints;

    const zoomStatus =
      outcome === "created"
        ? "created"
        : outcome === "recreated"
          ? "recreated"
          : undefined;

    let zoomMailSent = false;
    let smtpSent = false;

    const mailFrom = process.env.ZOOM_MAIL_FROM?.trim();
    if (mailFrom) {
      try {
        const mailRes = await sendZoomMailEmail({
          from: mailFrom,
          to: email,
          subject: "Activate your Zoom account (OneClinic)",
          text: buildSmtpInstructionsText({
            doctorName,
            email,
            outcome,
            zoomLinks: hints.zoom_links,
          }),
        });
        zoomMailSent = !!mailRes.ok;
        if (!mailRes.ok && mailRes.error) {
          console.error("zoom resend-invitation Zoom Mail:", mailRes.error);
        }
      } catch (mailErr) {
        console.error("zoom resend-invitation Zoom Mail:", mailErr);
      }
    }

    const smtpRes = await sendEmail({
      to: email,
      subject:
        outcome === "already_active"
          ? "Zoom account — sign in (OneClinic)"
          : "Zoom account — set up and sign in (OneClinic)",
      text: buildSmtpInstructionsText({
        doctorName,
        email,
        outcome,
        zoomLinks: hints.zoom_links,
      }),
    });
    smtpSent = smtpRes.ok;
    if (!smtpRes.ok && "error" in smtpRes && smtpRes.error && !smtpRes.error.includes("Missing SMTP")) {
      console.error("zoom resend-invitation SMTP:", smtpRes.error);
    }

    const deliveryParts: string[] = [];
    if (smtpSent) {
      deliveryParts.push(
        "Instructions were sent to this email address via the clinic SMTP server (SMTP_* env).",
      );
    }
    if (zoomMailSent) {
      deliveryParts.push(`A copy was sent via Zoom Mail from ${mailFrom}.`);
    }
    if (!smtpSent && !zoomMailSent) {
      deliveryParts.push(
        "Configure SMTP_* or ZOOM_MAIL_FROM so this app can email instructions directly.",
      );
    }

    if (outcome === "already_active") {
      return NextResponse.json({
        ok: true,
        already_active: true,
        message:
          "This email is already an active Zoom user. Sign-in instructions were sent by email if SMTP or Zoom Mail is configured.",
        zoom_user_id: result.zoom_user_id,
        delivery_note: deliveryParts.join(" "),
        backup_email_sent: zoomMailSent,
        smtp_sent: smtpSent,
        notice: smtpSent
          ? undefined
          : "Set SMTP_* environment variables to email instructions from your clinic domain.",
      });
    }

    const baseMessage =
      outcome === "created"
        ? "Zoom user was created on the clinic account."
        : "Zoom user was recreated on the clinic account.";

    return NextResponse.json({
      ok: true,
      message: baseMessage,
      outcome,
      zoom_user_id: result.zoom_user_id,
      zoom_status: zoomStatus,
      method: outcome === "recreated" ? "recreate" : "create",
      zoom_links: hints.zoom_links,
      delivery_note: deliveryParts.join(" "),
      backup_email_sent: zoomMailSent,
      smtp_sent: smtpSent,
      notice:
        "Zoom may send mail from noreply@zoom.us (not guaranteed). If SMTP_* is set, the doctor also receives instructions from your clinic email.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("zoom resend-invitation:", error);
    return NextResponse.json(
      { ok: false, error: message || "Failed to resend Zoom invitation" },
      { status: 500 },
    );
  }
}
