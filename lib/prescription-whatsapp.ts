import { wahaSendText, toWhatsAppChatId } from "@/lib/waha";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export type SendPrescriptionWhatsAppResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | "missing_config"
        | "whatsapp_disabled"
        | "no_mobile"
        | "invalid_phone"
        | "delivery_failed";
      detail?: string;
    };

export async function sendPrescriptionOnWhatsApp(options: {
  bookingId: number;
  customerId: number;
  pdfUrl: string;
  currentDateTime: string;
  prescriptionId: number;
  appBaseUrl: string;
}): Promise<SendPrescriptionWhatsAppResult> {
  const attemptLogs: string[] = [];
  const { bookingId, customerId, pdfUrl, currentDateTime, prescriptionId, appBaseUrl } = options;

  if (!supabaseUrl || !supabaseAnonKey) {
    return { ok: false, reason: "missing_config" };
  }

  const sendWahaFileByUrl = async (
    baseUrl: string,
    apiKey: string,
    sessionName: string,
    chatId: string,
    fileUrl: string,
    captionText: string
  ) => {
    const base = (baseUrl || "").trim().replace(/\/+$/, "");
    const headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Api-Key": (apiKey || "").trim(),
    };
    const payload = {
      session: sessionName,
      chatId,
      file: {
        mimetype: "application/pdf",
        filename: `prescription-${bookingId}.pdf`,
        url: fileUrl,
      },
      caption: captionText || "",
    };

    let res = await fetch(`${base}/api/sendFile`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    attemptLogs.push(`sendFile(url) status=${res.status}`);
    if (!res.ok) {
      const firstErr = await res.text();
      attemptLogs.push(`sendFile(url) body=${firstErr.slice(0, 500)}`);
      res = await fetch(`${base}/api/sendMedia`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      attemptLogs.push(`sendMedia(url) status=${res.status}`);
      if (!res.ok) {
        const mediaErr = await res.text();
        attemptLogs.push(`sendMedia(url) body=${mediaErr.slice(0, 500)}`);
        return { ok: false as const, error: mediaErr };
      }
      return { ok: true as const };
    }
    return { ok: true as const };
  };

  const sendWahaFileByBase64 = async (
    baseUrl: string,
    apiKey: string,
    sessionName: string,
    chatId: string,
    fileUrl: string,
    captionText: string
  ) => {
    const base = (baseUrl || "").trim().replace(/\/+$/, "");
    const headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Api-Key": (apiKey || "").trim(),
    };

    const fileRes = await fetch(fileUrl);
    if (!fileRes.ok) {
      attemptLogs.push(`fetch(pdf-url) status=${fileRes.status}`);
      return {
        ok: false as const,
        error: `Failed to fetch PDF for base64 upload: ${fileRes.status}`,
      };
    }
    const bytes = await fileRes.arrayBuffer();
    const base64Data = Buffer.from(bytes).toString("base64");

    const payload = {
      session: sessionName,
      chatId,
      file: {
        mimetype: "application/pdf",
        filename: `prescription-${bookingId}.pdf`,
        data: base64Data,
      },
      caption: captionText || "",
    };

    let res = await fetch(`${base}/api/sendFile`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    attemptLogs.push(`sendFile(base64) status=${res.status}`);
    if (!res.ok) {
      const firstErr = await res.text();
      attemptLogs.push(`sendFile(base64) body=${firstErr.slice(0, 500)}`);
      res = await fetch(`${base}/api/sendMedia`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      attemptLogs.push(`sendMedia(base64) status=${res.status}`);
      if (!res.ok) {
        const mediaErr = await res.text();
        attemptLogs.push(`sendMedia(base64) body=${mediaErr.slice(0, 500)}`);
        return { ok: false as const, error: mediaErr };
      }
      return { ok: true as const };
    }
    return { ok: true as const };
  };

  const readHeaders = {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
    "Accept-Profile": "doctor_booking_system",
  };
  const writeHeaders = {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
    "Accept-Profile": "doctor_booking_system",
    "Content-Profile": "doctor_booking_system",
  };

  const [waConfigRes, customerRes, bookingRes] = await Promise.all([
    fetch(`${supabaseUrl}/rest/v1/whatsapp_config?select=*&order=id.desc&limit=1`, {
      headers: readHeaders,
    }),
    fetch(`${supabaseUrl}/rest/v1/customers?id=eq.${customerId}&select=name,mobile`, {
      headers: readHeaders,
    }),
    fetch(
      `${supabaseUrl}/rest/v1/bookings?id=eq.${bookingId}&select=booking_reference,appointment_date,appointment_time`,
      { headers: readHeaders }
    ),
  ]);

  const waConfigRows = waConfigRes.ok ? await waConfigRes.json() : [];
  const customerRows = customerRes.ok ? await customerRes.json() : [];
  const bookingRows = bookingRes.ok ? await bookingRes.json() : [];
  const waConfig = waConfigRows?.[0];
  const customer = customerRows?.[0];
  const booking = bookingRows?.[0];

  if (!waConfig?.is_enabled) {
    return { ok: false, reason: "whatsapp_disabled" };
  }
  if (!customer?.mobile) {
    return { ok: false, reason: "no_mobile" };
  }

  const chatId = toWhatsAppChatId(customer.mobile);
  if (!chatId) {
    return { ok: false, reason: "invalid_phone" };
  }

  const caption =
    `Hi ${customer.name || "Patient"}, your prescription is ready.\n` +
    `Ref: ${booking?.booking_reference || bookingId}\n` +
    `Date: ${booking?.appointment_date || ""} ${booking?.appointment_time || ""}`.trim();

  const fileSend = await sendWahaFileByUrl(
    waConfig.base_url,
    waConfig.api_key,
    waConfig.session_name || "default",
    chatId,
    pdfUrl,
    caption
  );

  const fileSendWithBase64 = fileSend.ok
    ? fileSend
    : await sendWahaFileByBase64(
        waConfig.base_url,
        waConfig.api_key,
        waConfig.session_name || "default",
        chatId,
        pdfUrl,
        caption
      );

  const appPdfLink = `${appBaseUrl.replace(/\/+$/, "")}/api/prescription/public/${prescriptionId}`;

  const sendResult = fileSendWithBase64.ok
    ? fileSendWithBase64
    : await wahaSendText(
        waConfig.base_url,
        waConfig.api_key,
        waConfig.session_name || "default",
        chatId,
        `${caption}\nDownload PDF: ${appPdfLink}`
      );
  if (!fileSendWithBase64.ok) {
    attemptLogs.push(`sendText(fallback) status=${sendResult.ok ? "ok" : "failed"}`);
    if (!sendResult.ok) {
      attemptLogs.push(`sendText(fallback) body=${String(sendResult.error || "").slice(0, 500)}`);
    }
  }

  await fetch(`${supabaseUrl}/rest/v1/whatsapp_logs`, {
    method: "POST",
    headers: writeHeaders,
    body: JSON.stringify({
      booking_id: bookingId,
      customer_id: customerId,
      phone: customer.mobile,
      message_body: fileSendWithBase64.ok ? caption : `${caption}\nDownload PDF: ${appPdfLink}`,
      status: sendResult.ok ? "sent" : "failed",
      error_message: [
        `url-send=${fileSend.ok ? "ok" : "failed"}`,
        `base64-send=${fileSendWithBase64.ok ? "ok" : "failed"}`,
        `fallback-text=${!fileSendWithBase64.ok ? (sendResult.ok ? "ok" : "failed") : "not-used"}`,
        `attempts=${attemptLogs.join(" | ")}`,
        !sendResult.ok ? `final-error=${String(sendResult.error || "").slice(0, 500)}` : null,
      ]
        .filter(Boolean)
        .join(" ; "),
      created_at: currentDateTime,
    }),
  });

  if (!sendResult.ok) {
    return {
      ok: false,
      reason: "delivery_failed",
      detail: "error" in sendResult ? String(sendResult.error || "") : undefined,
    };
  }
  return { ok: true };
}
