import { NextRequest, NextResponse } from 'next/server';
import { wahaSendText, toWhatsAppChatId } from '@/lib/waha';
import { createZoomMeeting, getZoomAccessToken } from '@/lib/zoom';
import { sendZoomMailEmail } from '@/lib/zoom-mail';
import { findExistingCustomerForBooking, phoneCoreDigits, phonesMatch } from '@/lib/customer-match';
import { findDuplicatePatientByPriority } from '@/lib/patient-lookup';
import { sendEmail } from '@/lib/email';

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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      first_name,
      last_name,
      email,
      phone,
      customer_id: selected_customer_id,
      patient_flow,
      doctor_id,
      service_id,
      appointment_date,
      appointment_time,
      appointment_end_time,
      payment_id,
      razorpay_order_id,
      razorpay_payment_id,
      amount,
      currency,
      is_free_consultation,
      patient_issue,
      payment_status: requested_payment_status,
    } = body;

    console.log('Received booking data:', body);

    const emailTrim =
      typeof email === 'string' && email.trim() ? email.trim() : '';
    const fullName = `${first_name} ${last_name || ''}`.trim();

    // Validate required fields (email optional)
    if (!first_name || !phone || !doctor_id || !service_id || !appointment_date || !appointment_time || !appointment_end_time) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const readSchemaHeaders = {
      'apikey': supabaseAnonKey as string,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    const doctorAvailRes = await fetch(
      `${supabaseUrl}/rest/v1/doctors?id=eq.${doctor_id}&deleted_at=is.null&select=id`,
      { method: 'GET', headers: readSchemaHeaders },
    );
    const doctorAvailRows = doctorAvailRes.ok ? await doctorAvailRes.json() : [];
    if (!Array.isArray(doctorAvailRows) || doctorAvailRows.length === 0) {
      return NextResponse.json(
        { error: 'This doctor is not available for booking.' },
        { status: 400 },
      );
    }

    // --- Unified Free Consultation Restriction ---
    if (is_free_consultation) {
      // 1. Check Lead Form table (public schema)
      const freeApptCheckUrl = `${supabaseUrl}/rest/v1/free_appointments?phone=eq.${encodeURIComponent(phone)}&select=id`;
      const freeApptCheckResponse = await fetch(freeApptCheckUrl, {
        headers: {
          'apikey': supabaseAnonKey as string,
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Accept-Profile': 'public',
        }
      });
      if (freeApptCheckResponse.ok) {
        const data = await freeApptCheckResponse.json();
        if (data && data.length > 0) {
          return NextResponse.json(
            { error: 'You already used your request for a free consultation. Please book a regular appointment or use a different mobile number.' },
            { status: 400 }
          );
        }
      }

      // 2. Check Bookings table (doctor_booking_system schema)
      const core = phoneCoreDigits(phone);
      if (core.length >= 8) {
        const customersUrl = `${supabaseUrl}/rest/v1/customers?mobile=ilike.*${core}*&deleted_at=is.null&select=id,mobile`;
        const customersRes = await fetch(customersUrl, {
          headers: {
            'apikey': supabaseAnonKey as string,
            'Authorization': `Bearer ${supabaseAnonKey}`,
            'Accept-Profile': 'doctor_booking_system',
          }
        });
        if (customersRes.ok) {
          const matchedCustomers = await customersRes.json();
          const matchedIds = matchedCustomers
            .filter((c: any) => phonesMatch(phone, c.mobile))
            .map((c: any) => c.id);

          if (matchedIds.length > 0) {
            const bookingCheckUrl = `${supabaseUrl}/rest/v1/bookings?customer_id=in.(${matchedIds.join(',')})&payment_status=eq.Free&select=id`;
            const bookingCheckRes = await fetch(bookingCheckUrl, {
              headers: {
                'apikey': supabaseAnonKey as string,
                'Authorization': `Bearer ${supabaseAnonKey}`,
                'Accept-Profile': 'doctor_booking_system',
              }
            });
            if (bookingCheckRes.ok) {
              const bookings = await bookingCheckRes.json();
              if (bookings && bookings.length > 0) {
                return NextResponse.json(
                  { error: 'You already used your request for a free consultation. Please book a regular appointment or use a different mobile number.' },
                  { status: 400 }
                );
              }
            }
          }
        }
      }
    }

    const currentDateTime = new Date().toISOString();
    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system'
    };

    let customer_id: number;

    if (selected_customer_id) {
      customer_id = Number(selected_customer_id);
      if (!Number.isFinite(customer_id) || customer_id <= 0) {
        return NextResponse.json(
          { error: 'Invalid selected patient record.' },
          { status: 400 },
        );
      }
      const customerResponse = await fetch(
        `${supabaseUrl}/rest/v1/customers?id=eq.${customer_id}&deleted_at=is.null&select=id,email`,
        { method: 'GET', headers: readSchemaHeaders },
      );
      const customerRows = customerResponse.ok ? await customerResponse.json() : [];
      if (!Array.isArray(customerRows) || customerRows.length === 0) {
        return NextResponse.json(
          { error: 'Selected patient record was not found.' },
          { status: 400 },
        );
      }
      if (emailTrim && !(customerRows[0].email || '').trim()) {
        await fetch(`${supabaseUrl}/rest/v1/customers?id=eq.${customer_id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            email: emailTrim,
            updated_at: currentDateTime,
          }),
        });
      }
    } else {
      if (patient_flow === 'new') {
        const duplicate = await findDuplicatePatientByPriority({
          supabaseUrl: supabaseUrl!,
          supabaseKey: supabaseAnonKey!,
          profile: 'doctor_booking_system',
          phone,
          email: emailTrim || null,
        });

        if (duplicate) {
          return NextResponse.json(
            {
              error: 'We found an existing patient record associated with this phone/email.',
              duplicate_patient: duplicate.patient,
              match_type: duplicate.matchType,
            },
            { status: 409 },
          );
        }
      }

      // Step 1: Match existing patient by same name + same/mostly-same phone, else by email; otherwise create.
      const existingCustomer = await findExistingCustomerForBooking({
        supabaseUrl: supabaseUrl!,
        supabaseAnonKey: supabaseAnonKey!,
        profile: 'doctor_booking_system',
        fullName,
        phone,
        email: emailTrim || null,
      });

      if (existingCustomer) {
        customer_id = existingCustomer.id;
        if (emailTrim && !(existingCustomer.email || '').trim()) {
          await fetch(`${supabaseUrl}/rest/v1/customers?id=eq.${customer_id}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({
              email: emailTrim,
              updated_at: currentDateTime,
            }),
          });
        }
      } else {
        const customerUrl = `${supabaseUrl}/rest/v1/customers`;
        const customerResponse = await fetch(customerUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            name: fullName,
            email: emailTrim || null,
            mobile: phone,
            age: null,
            gender: null,
            address: null,
            created_at: currentDateTime,
            updated_at: currentDateTime,
          }),
        });

        if (!customerResponse.ok) {
          const error = await customerResponse.json();
          console.error('Failed to create customer:', error);
          return NextResponse.json(
            { error: 'Failed to create customer', details: error.message },
            { status: 500 }
          );
        }

        const customerData = await customerResponse.json();
        customer_id = customerData[0].id;
      }
    }

    // Step 3: Resolve doctor-specific fee for this service
    const doctorServiceUrl = `${supabaseUrl}/rest/v1/doctor_services?doctor_id=eq.${doctor_id}&service_id=eq.${service_id}&select=fee&limit=1`;
    const doctorServiceResponse = await fetch(doctorServiceUrl, {
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Accept-Profile': 'doctor_booking_system',
      }
    });

    if (!doctorServiceResponse.ok) {
      return NextResponse.json(
        { error: 'Failed to resolve doctor service pricing' },
        { status: 500 }
      );
    }

    const doctorServiceRows = await doctorServiceResponse.json();
    if (!Array.isArray(doctorServiceRows) || doctorServiceRows.length === 0) {
      return NextResponse.json(
        { error: 'Selected doctor does not provide this service' },
        { status: 400 }
      );
    }

    let resolvedAmount = Number(doctorServiceRows[0].fee || 0);

    if (is_free_consultation) {
      resolvedAmount = 0;
    }

    // Step 4: Use temporary booking reference, then normalize after insert using booking id.
    const booking_reference = `TMP-${Date.now()}`;

    // Step 5: Determine payment status — use explicitly provided value if given, otherwise auto-detect
    const VALID_PAYMENT_STATUSES = ['Pending', 'Paid', 'Free', 'Failed', 'Cash', 'Upi', 'Neft'];
    const payment_status = requested_payment_status && VALID_PAYMENT_STATUSES.includes(requested_payment_status)
      ? requested_payment_status
      : payment_id || razorpay_payment_id
        ? 'Paid'
        : resolvedAmount === 0
          ? 'Free'
          : 'Pending';

    // Step 6: Create booking
    const bookingUrl = `${supabaseUrl}/rest/v1/bookings`;
    const bookingResponse = await fetch(bookingUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        booking_reference,
        customer_id,
        doctor_id: parseInt(doctor_id),
        service_id: parseInt(service_id),
        appointment_date,
        appointment_time,
        appointment_end_time,
        booking_status: 'Confirmed',
        payment_status,
        meeting_link: null,
        prescription_file: null,
        notes: (() => {
          const issueStr = patient_issue?.trim() ? `Patient Issue: ${patient_issue.trim()}` : null;
          let base: string | null = null;
          if (is_free_consultation) {
            base = 'Free consultation booking';
          } else if (payment_id) {
            base = `Payment ID: ${payment_id}`;
          } else if (razorpay_payment_id) {
            base = `Razorpay Payment ID: ${razorpay_payment_id}, Order ID: ${razorpay_order_id}`;
          }
          if (base && issueStr) return `${base}\n${issueStr}`;
          if (issueStr) return issueStr;
          return base;
        })(),
        created_at: currentDateTime,
        updated_at: currentDateTime,
      }),
    });

    if (!bookingResponse.ok) {
      const error = await bookingResponse.json();
      console.error('Failed to create booking:', error);
      return NextResponse.json(
        { error: 'Failed to create booking', details: error.message },
        { status: 500 }
      );
    }

    const bookingData = await bookingResponse.json();
    const booking_id = bookingData[0].id;
    const simpleBookingReference = `BK${String(booking_id).padStart(6, '0')}`;

    // Normalize booking reference to a simple fixed format from root.
    await fetch(`${bookingUrl}?id=eq.${booking_id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        booking_reference: simpleBookingReference,
        updated_at: currentDateTime,
      }),
    });

    // Fetch doctor/service details for WhatsApp message + Zoom invitees.
    const [doctorRes, serviceRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/doctors?id=eq.${doctor_id}&select=doctor_name,email,mobile`, {
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Accept-Profile': 'doctor_booking_system',
        },
      }),
      fetch(`${supabaseUrl}/rest/v1/services?id=eq.${service_id}&select=service_name`, {
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Accept-Profile': 'doctor_booking_system',
        },
      }),
    ]);

    const doctorRows = doctorRes.ok ? await doctorRes.json() : [];
    const serviceRows = serviceRes.ok ? await serviceRes.json() : [];
    const doctorName = doctorRows?.[0]?.doctor_name || "Doctor";
    const doctorEmail = doctorRows?.[0]?.email || null;
    const doctorMobile = doctorRows?.[0]?.mobile || null;
    const serviceName = serviceRows?.[0]?.service_name || "Service";

    let zoomJoinUrl: string | null = null;
    let zoomError = "";

    // Step 7a: Create Zoom meeting
    try {
      const inviteeEmails = Array.from(
        new Set([doctorEmail || null, emailTrim || null].filter(Boolean) as string[])
      );

      const adminHost = process.env.ZOOM_HOST_EMAIL?.trim();
      const doctorEmailNorm = doctorEmail?.trim();

      // Fetch active Zoom users to avoid trying invalid hosts
      const zoomAccessToken = await getZoomAccessToken();
      const usersRes = await fetch("https://api.zoom.us/v2/users?status=active&page_size=100", {
        headers: { Authorization: `Bearer ${zoomAccessToken}` }
      });
      const usersJson = usersRes.ok ? await usersRes.json() : {};
      const activeEmails = new Set(
        (usersJson.users || []).map((u: any) => (u.email || "").toLowerCase().trim())
      );

      // Determine the best strategy
      let selectedHostEmail: string | undefined = undefined;
      let selectedAltHosts: string[] | undefined = undefined;

      if (doctorEmailNorm && activeEmails.has(doctorEmailNorm.toLowerCase())) {
        // Strategy 1: Doctor as host
        selectedHostEmail = doctorEmailNorm;
      } else if (adminHost && activeEmails.has(adminHost.toLowerCase())) {
        // Strategy 2: Admin as host. If doctor email is valid Zoom user, add as alt host, else no alt host
        selectedHostEmail = adminHost;
        if (doctorEmailNorm && activeEmails.has(doctorEmailNorm.toLowerCase())) {
          selectedAltHosts = [doctorEmailNorm];
        }
      }

      // Create meeting using the chosen host
      const zoomRes = await createZoomMeeting({
        topic: `Appointment ${simpleBookingReference}`,
        startDate: appointment_date,
        startTime: appointment_time,
        endTime: appointment_end_time,
        hostEmail: selectedHostEmail,
        alternativeHostEmails: selectedAltHosts,
        inviteeEmails,
      });

      zoomJoinUrl = zoomRes.joinUrl;

      // Update booking with the new meeting link
      const patchRes = await fetch(`${bookingUrl}?id=eq.${booking_id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          meeting_link: zoomJoinUrl,
          updated_at: currentDateTime,
        }),
      });
      if (!patchRes.ok) {
        throw new Error("Failed to save Zoom link to database.");
      }

      bookingData[0].meeting_link = zoomJoinUrl;
    } catch (err: unknown) {
      const errMsg = errorToMessage(err);
      console.error('Zoom meeting creation failed:', errMsg);
      zoomError = errMsg;
    }

    let whatsappSent = false;
    let whatsappError = "";

    // Step 7b: Send notifications (WhatsApp; Zoom invite emails are handled by Zoom/Zoom account settings)
    try {
      let waConfig: WhatsAppConfig | null = null;
      try {
        const waConfigResponse = await fetch(
          `${supabaseUrl}/rest/v1/whatsapp_config?select=*&order=id.desc&limit=1`,
          {
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`,
              'Accept-Profile': 'doctor_booking_system',
            },
          }
        );
        const waConfigRows = waConfigResponse.ok ? await waConfigResponse.json() : [];
        waConfig = waConfigRows?.[0] ?? null;
      } catch (waCfgErr: unknown) {
        console.error('WhatsApp config fetch failed:', errorToMessage(waCfgErr));
      }
      const chatId = toWhatsAppChatId(phone);
      const adminPhone = waConfig?.admin_phone || waConfig?.owner_phone;
      const adminChatId = adminPhone ? toWhatsAppChatId(adminPhone) : null;
      const doctorPhone = doctorMobile;
      const doctorChatId = doctorPhone ? toWhatsAppChatId(doctorPhone) : null;

      const zoomLine = zoomJoinUrl ? `\nZoom: ${zoomJoinUrl}` : "";
      const messageText =
        `Hi ${first_name}, your appointment is confirmed.\n` +
        `Ref: ${simpleBookingReference}\n` +
        `Doctor: ${doctorName}\n` +
        `Service: ${serviceName}\n` +
        `Date: ${appointment_date}\n` +
        `Time: ${appointment_time} - ${appointment_end_time}\n` +
        `${zoomLine}\n` +
        `Thank you.`;

      const messageTextAdmin =
        `Admin: Appointment confirmed\n` +
        `Ref: ${simpleBookingReference}\n` +
        `Patient: ${first_name} ${last_name || ""}`.trim() +
        `\nDoctor: ${doctorName}\n` +
        `Service: ${serviceName}\n` +
        `When: ${appointment_date} ${appointment_time} - ${appointment_end_time}\n` +
        `${zoomLine ? zoomLine.trim() : ""}\n` +
        `Thank you.`;

      const messageTextDoctor =
        `Doctor: New appointment link\n` +
        `Ref: ${simpleBookingReference}\n` +
        `Patient: ${first_name} ${last_name || ""}`.trim() +
        `\nService: ${serviceName}\n` +
        `When: ${appointment_date} ${appointment_time} - ${appointment_end_time}\n` +
        `${zoomLine ? zoomLine.trim() : ""}\n` +
        `Thank you.`;

      const notificationPromises: Promise<any>[] = [];

      // Email reminders via Zoom Mail API (best-effort).
      if (zoomJoinUrl && doctorEmail) {
        const zoomMailFrom = process.env.ZOOM_MAIL_FROM?.trim() || doctorEmail;
        notificationPromises.push(
          sendZoomMailEmail({
            from: zoomMailFrom,
            to: doctorEmail,
            subject: `Appointment Confirmed (${simpleBookingReference})`,
            text:
              `Hello Dr. ${doctorName},\n\n` +
              `You have a confirmed appointment.\n\n` +
              `Patient: ${first_name} ${last_name || ""}`.trim() +
              `\nService: ${serviceName}\n` +
              `Ref: ${simpleBookingReference}\n` +
              `When: ${appointment_date} ${appointment_time} - ${appointment_end_time}\n\n` +
              `Zoom join link:\n${zoomJoinUrl}\n\n` +
              `Thank you.`,
          }).catch(err => console.error('Zoom mail send to doctor failed:', err))
        );
      }

      if (zoomJoinUrl && emailTrim) {
        const zoomMailFrom = process.env.ZOOM_MAIL_FROM?.trim() || doctorEmail || "";
        if (zoomMailFrom) {
          notificationPromises.push(
            sendZoomMailEmail({
              from: zoomMailFrom,
              to: emailTrim,
              subject: `Appointment Confirmed (${simpleBookingReference})`,
              text:
                `Hi ${first_name},\n\n` +
                `Your appointment is confirmed.\n\n` +
                `Doctor: ${doctorName}\n` +
                `Service: ${serviceName}\n` +
                `Ref: ${simpleBookingReference}\n` +
                `When: ${appointment_date} ${appointment_time} - ${appointment_end_time}\n\n` +
                `Zoom join link (you can join anytime with this link):\n${zoomJoinUrl}\n\n` +
                `Thank you.`,
            }).catch(err => console.error('Zoom mail send to patient failed:', err))
          );
        }
      }

      // WhatsApp notifications (Patient + Admin + Doctor).
      if (waConfig?.is_enabled) {
        async function sendAndLog(opts: {
          recipientChatId: string;
          recipientPhone: string;
          body: string;
        }) {
          const sendResult = await wahaSendText(
            waConfig!.base_url,
            waConfig!.api_key,
            waConfig!.session_name || "default",
            opts.recipientChatId,
            opts.body,
          );

          await fetch(`${supabaseUrl}/rest/v1/whatsapp_logs`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              booking_id,
              customer_id,
              phone: opts.recipientPhone,
              message_body: opts.body,
              status: sendResult.ok ? "sent" : "failed",
              error_message: sendResult.ok ? null : sendResult.error,
              created_at: currentDateTime,
            }),
          });

          return sendResult;
        }

        if (chatId) {
          notificationPromises.push(
            sendAndLog({
              recipientChatId: chatId,
              recipientPhone: phone,
              body: messageText,
            }).then((res) => {
              if (res.ok) {
                whatsappSent = true;
              } else {
                whatsappError = res.error || "WhatsApp API provider failed to send message";
              }
            }).catch(err => {
              whatsappError = errorToMessage(err);
            })
          );
        } else {
          whatsappError = "No mobile number available for patient";
        }

        if (adminChatId && adminPhone) {
          notificationPromises.push(
            sendAndLog({
              recipientChatId: adminChatId,
              recipientPhone: adminPhone,
              body: messageTextAdmin,
            }).catch(err => console.error('WhatsApp send to admin failed:', err))
          );
        }

        if (doctorChatId && doctorPhone) {
          notificationPromises.push(
            sendAndLog({
              recipientChatId: doctorChatId,
              recipientPhone: doctorPhone,
              body: messageTextDoctor,
            }).catch(err => console.error('WhatsApp send to doctor failed:', err))
          );
        }
      } else {
        whatsappError = "WhatsApp notifications are disabled in configuration";
      }

      await Promise.all(notificationPromises);
    } catch (waError: unknown) {
      const errMsg = errorToMessage(waError);
      console.error('WhatsApp notification failed:', errMsg);
      whatsappError = errMsg;
    }

    // Fallback email to patient if WhatsApp failed
    if (!whatsappSent && emailTrim) {
      try {
        const appClinicName = process.env.CLINIC_NAME || "OneClinic Hospital";
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
            <div style="text-align: center; border-bottom: 2px solid #0d9488; padding-bottom: 10px; margin-bottom: 20px;">
              <h2 style="color: #0d9488; margin: 0;">${appClinicName}</h2>
            </div>
            <p>Hi ${first_name},</p>
            <p>Your appointment has been confirmed. we have sent the booking details to your email.</p>
            <div style="background-color: #f9f9f9; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #555; width: 120px;">Booking Ref:</td>
                  <td style="padding: 6px 0; color: #333;">${simpleBookingReference}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #555;">Doctor:</td>
                  <td style="padding: 6px 0; color: #333;">${doctorName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #555;">Service:</td>
                  <td style="padding: 6px 0; color: #333;">${serviceName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #555;">Date:</td>
                  <td style="padding: 6px 0; color: #333;">${appointment_date}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #555;">Time Slot:</td>
                  <td style="padding: 6px 0; color: #333;">${appointment_time} - ${appointment_end_time}</td>
                </tr>
              </table>
            </div>
            ${zoomJoinUrl ? `
              <div style="text-align: center; margin: 30px 0;">
                <a href="${zoomJoinUrl}" target="_blank" style="background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 6px; display: inline-block;">
                  Join Zoom Meeting
                </a>
                <p style="font-size: 12px; color: #666; margin-top: 10px;">Or click this link: <a href="${zoomJoinUrl}" style="color: #0d9488;">${zoomJoinUrl}</a></p>
              </div>
            ` : ''}
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #888; text-align: center;">This is an automated confirmation email from ${appClinicName}. Please do not reply directly to this email.</p>
          </div>
        `;

        await sendEmail({
          to: emailTrim,
          subject: `Appointment Confirmation - ${simpleBookingReference}`,
          text: `Hi ${first_name}, your appointment is confirmed with ${doctorName} on ${appointment_date} at ${appointment_time}. Zoom link: ${zoomJoinUrl || 'None'}.`,
          html: emailHtml
        });
      } catch (mailErr: unknown) {
        console.error('Fallback email sending failed:', errorToMessage(mailErr));
      }
    }

    // Step 8: If payment was made, save payment details in payment table
    if (razorpay_payment_id && razorpay_order_id) {
      try {
        const paymentUrl = `${supabaseUrl}/rest/v1/payments`;
        const paymentPayload = {
          booking_id,
          amount: resolvedAmount || amount || 0,
          currency: currency || 'INR',
          payment_status: 'Paid',
          payment_gateway: 'Razorpay',
          transaction_reference: `${razorpay_order_id}|${razorpay_payment_id}`,
          payment_date: currentDateTime,
          created_at: currentDateTime,
        };

        const paymentResponse = await fetch(paymentUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(paymentPayload),
        });

        if (!paymentResponse.ok) {
          console.error('Failed to create payment record. Status:', paymentResponse.status);
        }
      } catch (paymentError: unknown) {
        console.error('Error creating payment record:', errorToMessage(paymentError));
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Booking created successfully',
      whatsappSent,
      whatsappError: whatsappSent ? undefined : whatsappError,
      zoomError: zoomJoinUrl ? undefined : zoomError,
      data: {
        booking: {
          ...bookingData[0],
          booking_reference: simpleBookingReference,
        },
        customer_id,
        booking_reference: simpleBookingReference,
        payment_status,
      },
    });
  } catch (error: unknown) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: errorToMessage(error) },
      { status: 500 }
    );
  }
}
