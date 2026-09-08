import { NextRequest, NextResponse } from "next/server";
import { wahaSendText, toWhatsAppChatId } from "@/lib/waha";
import { createZoomMeeting } from "@/lib/zoom";
import { sendZoomMailEmail } from "@/lib/zoom-mail";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type WhatsAppConfig = {
  base_url: string;
  api_key: string;
  session_name?: string | null;
  admin_phone?: string | null;
  owner_phone?: string | null;
  is_enabled: boolean;
};

function errorToMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return String(error);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await context.params;
    const booking_id = parseInt(idParam, 10);
    if (!Number.isFinite(booking_id)) {
      return NextResponse.json({ success: false, error: "Invalid booking id" }, { status: 400 });
    }

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ success: false, error: "Server configuration error" }, { status: 500 });
    }

    const headers = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Accept-Profile": "doctor_booking_system",
      "Content-Type": "application/json",
    };

    // 1. Fetch booking details
    const bookingRes = await fetch(
      `${supabaseUrl}/rest/v1/bookings?id=eq.${booking_id}&select=*`,
      { headers }
    );
    if (!bookingRes.ok) {
      const err = await bookingRes.json().catch(() => ({}));
      return NextResponse.json({ success: false, error: "Failed to load booking", details: err }, { status: 500 });
    }
    const bookingRows = await bookingRes.json();
    const booking = bookingRows?.[0];
    if (!booking) {
      return NextResponse.json({ success: false, error: "Booking not found" }, { status: 404 });
    }

    // 2. Fetch customer details
    const customerRes = await fetch(
      `${supabaseUrl}/rest/v1/customers?id=eq.${booking.customer_id}&select=name,email,mobile`,
      { headers }
    );
    const customerRows = customerRes.ok ? await customerRes.json() : [];
    const customer = customerRows?.[0];
    if (!customer) {
      return NextResponse.json({ success: false, error: "Customer associated with this booking not found" }, { status: 404 });
    }

    // 3. Fetch doctor details
    const doctorRes = await fetch(
      `${supabaseUrl}/rest/v1/doctors?id=eq.${booking.doctor_id}&select=doctor_name,email,mobile`,
      { headers }
    );
    const doctorRows = doctorRes.ok ? await doctorRes.json() : [];
    const doctor = doctorRows?.[0];
    if (!doctor) {
      return NextResponse.json({ success: false, error: "Doctor associated with this booking not found" }, { status: 404 });
    }

    // 4. Fetch service details
    const serviceRes = await fetch(
      `${supabaseUrl}/rest/v1/services?id=eq.${booking.service_id}&select=service_name`,
      { headers }
    );
    const serviceRows = serviceRes.ok ? await serviceRes.json() : [];
    const service = serviceRows?.[0];
    if (!service) {
      return NextResponse.json({ success: false, error: "Service associated with this booking not found" }, { status: 404 });
    }

    const currentDateTime = new Date().toISOString();
    let zoomJoinUrl = booking.meeting_link;

    // 5. Generate Zoom link if not present
    if (!zoomJoinUrl) {
      try {
        const inviteeEmails = Array.from(
          new Set([doctor.email || null, customer.email || null].filter(Boolean) as string[])
        );

        const adminHost = process.env.ZOOM_HOST_EMAIL?.trim() || undefined;
        const doctorEmailNorm = doctor.email?.trim() || undefined;

        type ZoomStrategy = {
          hostEmail?: string;
          alternativeHostEmails?: string[];
        };

        const strategies: ZoomStrategy[] = [];

        if (doctorEmailNorm) {
          strategies.push({
            hostEmail: doctorEmailNorm,
            alternativeHostEmails: undefined,
          });
        }

        if (
          adminHost &&
          doctorEmailNorm &&
          doctorEmailNorm.toLowerCase() !== adminHost.toLowerCase()
        ) {
          strategies.push({
            hostEmail: adminHost,
            alternativeHostEmails: [doctorEmailNorm],
          });
        }

        if (adminHost) {
          const sameAsDoctor =
            doctorEmailNorm &&
            adminHost.toLowerCase() === doctorEmailNorm.toLowerCase();
          if (!sameAsDoctor) {
            strategies.push({
              hostEmail: adminHost,
              alternativeHostEmails: undefined,
            });
          }
        }

        strategies.push({
          hostEmail: undefined,
          alternativeHostEmails: undefined,
        });

        let zoomRes: Awaited<ReturnType<typeof createZoomMeeting>> | null = null;
        let lastZoomErr: string | null = null;

        for (const s of strategies) {
          try {
            zoomRes = await createZoomMeeting({
              topic: `Appointment ${booking.booking_reference}`,
              startDate: booking.appointment_date,
              startTime: booking.appointment_time,
              endTime: booking.appointment_end_time,
              hostEmail: s.hostEmail,
              alternativeHostEmails: s.alternativeHostEmails,
              inviteeEmails,
            });
            break;
          } catch (e: unknown) {
            lastZoomErr = errorToMessage(e);
          }
        }

        if (zoomRes) {
          zoomJoinUrl = zoomRes.joinUrl;

          // Update booking with the new meeting link
          await fetch(`${supabaseUrl}/rest/v1/bookings?id=eq.${booking_id}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({
              meeting_link: zoomJoinUrl,
              updated_at: currentDateTime,
            }),
          });
        } else if (lastZoomErr) {
          console.error("Zoom meeting creation failed:", lastZoomErr);
        }
      } catch (zoomError: unknown) {
        console.error("Zoom meeting creation failed:", errorToMessage(zoomError));
      }
    }

    // 6. Send notifications (WhatsApp + Emails)
    let emailSent = false;
    let whatsappSent = false;
    let whatsappError = "";

    try {
      const doctorEmail = doctor.email;
      const emailTrim = customer.email?.trim() || "";
      const doctorName = doctor.doctor_name || "Doctor";
      const serviceName = service.service_name || "Service";
      const first_name = (customer.name || "").trim().split(/\s+/)[0] || "Patient";

      if (zoomJoinUrl && doctorEmail) {
        const zoomMailFrom = process.env.ZOOM_MAIL_FROM?.trim() || doctorEmail;
        await sendZoomMailEmail({
          from: zoomMailFrom,
          to: doctorEmail,
          subject: `Appointment Confirmed (${booking.booking_reference})`,
          text:
            `Hello Dr. ${doctorName},\n\n` +
            `You have a confirmed appointment.\n\n` +
            `Patient: ${customer.name || ""}`.trim() +
            `\nService: ${serviceName}\n` +
            `Ref: ${booking.booking_reference}\n` +
            `When: ${booking.appointment_date} ${booking.appointment_time} - ${booking.appointment_end_time}\n\n` +
            `Zoom join link:\n${zoomJoinUrl}\n\n` +
            `Thank you.`,
        }).then(() => { emailSent = true; }).catch(err => console.error('Zoom mail send to doctor failed:', err));
      }

      if (zoomJoinUrl && emailTrim) {
        const zoomMailFrom = process.env.ZOOM_MAIL_FROM?.trim() || doctorEmail || "";
        if (zoomMailFrom) {
          await sendZoomMailEmail({
            from: zoomMailFrom,
            to: emailTrim,
            subject: `Appointment Confirmed (${booking.booking_reference})`,
            text:
              `Hi ${first_name},\n\n` +
              `Your appointment is confirmed.\n\n` +
              `Doctor: ${doctorName}\n` +
              `Service: ${serviceName}\n` +
              `Ref: ${booking.booking_reference}\n` +
              `When: ${booking.appointment_date} ${booking.appointment_time} - ${booking.appointment_end_time}\n\n` +
              `Zoom join link (you can join anytime with this link):\n${zoomJoinUrl}\n\n` +
              `Thank you.`,
          }).then(() => { emailSent = true; }).catch(err => console.error('Zoom mail send to patient failed:', err));
        }
      }

      // WhatsApp Notifications
      let waConfig: WhatsAppConfig | null = null;
      try {
        const waConfigResponse = await fetch(
          `${supabaseUrl}/rest/v1/whatsapp_config?select=*&order=id.desc&limit=1`,
          {
            headers: {
              apikey: supabaseAnonKey,
              Authorization: `Bearer ${supabaseAnonKey}`,
              "Accept-Profile": "doctor_booking_system",
            },
          }
        );
        const waConfigRows = waConfigResponse.ok ? await waConfigResponse.json() : [];
        waConfig = waConfigRows?.[0] ?? null;
      } catch (waCfgErr: unknown) {
        console.error('WhatsApp config fetch failed:', errorToMessage(waCfgErr));
      }

      if (waConfig?.is_enabled) {
        const phone = customer.mobile;
        const chatId = phone ? toWhatsAppChatId(phone) : null;
        const zoomLine = zoomJoinUrl ? `\nZoom: ${zoomJoinUrl}` : "";
        const messageText =
          `Hi ${first_name}, your appointment is confirmed.\n` +
          `Ref: ${booking.booking_reference}\n` +
          `Doctor: ${doctorName}\n` +
          `Service: ${serviceName}\n` +
          `Date: ${booking.appointment_date}\n` +
          `Time: ${booking.appointment_time} - ${booking.appointment_end_time}\n` +
          `${zoomLine}\n` +
          `Thank you.`;

        if (chatId && phone) {
          const sendResult = await wahaSendText(
            waConfig.base_url,
            waConfig.api_key,
            waConfig.session_name || "default",
            chatId,
            messageText,
          );

          await fetch(`${supabaseUrl}/rest/v1/whatsapp_logs`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              booking_id,
              customer_id: booking.customer_id,
              phone: phone,
              message_body: messageText,
              status: sendResult.ok ? "sent" : "failed",
              error_message: sendResult.ok ? null : sendResult.error,
              created_at: currentDateTime,
            }),
          });

          if (sendResult.ok) {
            whatsappSent = true;
          } else {
            whatsappError = sendResult.error || "Failed to send WhatsApp message via provider";
          }
        } else {
          whatsappError = "No mobile number available for patient";
        }
      } else {
        whatsappError = "WhatsApp notifications are disabled in configuration";
      }
    } catch (waError: unknown) {
      console.error('Notification sending failed:', errorToMessage(waError));
      whatsappError = errorToMessage(waError);
    }

    return NextResponse.json({
      success: true,
      emailSent,
      whatsappSent,
      whatsappError: whatsappSent ? undefined : whatsappError,
      meeting_link: zoomJoinUrl,
    });
  } catch (error: unknown) {
    console.error("Booking resend API error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error", details: errorToMessage(error) },
      { status: 500 }
    );
  }
}
