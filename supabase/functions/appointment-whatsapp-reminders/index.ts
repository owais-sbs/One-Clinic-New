type WhatsAppConfig = {
  base_url: string;
  api_key: string;
  session_name?: string | null;
  is_enabled: boolean;
};

type ReminderBooking = {
  id: number;
  booking_reference: string | null;
  customer_id: number;
  appointment_date: string;
  appointment_time: string;
  booking_status: string | null;
  reminder_24h_sent: boolean | null;
  reminder_sent: boolean | null;
  customers?: { name?: string | null; mobile?: string | null } | null;
  doctors?: { doctor_name?: string | null; mobile?: string | null } | null;
};

type ReminderKind = {
  label: "24-hour" | "30-minute";
  minutesBefore: number;
  sentField: "reminder_24h_sent" | "reminder_sent";
  sentAtField: "reminder_24h_sent_at" | "reminder_sent_at";
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const TIME_ZONE = Deno.env.get("ZOOM_TIMEZONE") || "Asia/Kolkata";
const ACTIVE_STATUSES = ["Confirmed", "Rescheduled"];
const REMINDER_KINDS: ReminderKind[] = [
  {
    label: "24-hour",
    minutesBefore: 24 * 60,
    sentField: "reminder_24h_sent",
    sentAtField: "reminder_24h_sent_at",
  },
  {
    label: "30-minute",
    minutesBefore: 30,
    sentField: "reminder_sent",
    sentAtField: "reminder_sent_at",
  },
];

function restHeaders(write = false): Record<string, string> {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
    "Accept-Profile": "doctor_booking_system",
    ...(write ? { "Content-Profile": "doctor_booking_system" } : {}),
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function parseYMD(dateStr: string): { y: number; m: number; d: number } {
  const [y, m, d] = dateStr.split("-").map((n) => Number(n));
  return { y, m, d };
}

function parseHMS(timeStr: string): { hh: number; mm: number; ss: number } {
  const parts = timeStr.split(":").map((n) => Number(n));
  return {
    hh: parts[0] ?? 0,
    mm: parts[1] ?? 0,
    ss: parts[2] ?? 0,
  };
}

function toZonedEpochMs(dateStr: string, timeStr: string, timeZone: string): number {
  const { y, m, d } = parseYMD(dateStr);
  const { hh, mm, ss } = parseHMS(timeStr);
  const utcGuess = Date.UTC(y, m - 1, d, hh, mm, ss);

  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = dtf.formatToParts(new Date(utcGuess));
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value;
  }

  const asUTC = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second),
  );

  return utcGuess - (asUTC - utcGuess);
}

function localDateInZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value;
  }

  return `${map.year}-${map.month}-${map.day}`;
}

function formatAppointmentTime(appointmentMs: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(appointmentMs));
}

function toWhatsAppChatId(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  return `${digits}@c.us`;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

function doctorLabel(name: string): string {
  return name.replace(/^dr\.?\s+/i, "").trim() || "Doctor";
}

async function fetchWhatsAppConfig(): Promise<WhatsAppConfig | null> {
  const params = new URLSearchParams();
  params.set("select", "base_url,api_key,session_name,is_enabled");
  params.set("is_enabled", "eq.true");
  params.set("order", "id.desc");
  params.set("limit", "1");

  const res = await fetch(`${SUPABASE_URL}/rest/v1/whatsapp_config?${params}`, {
    headers: restHeaders(),
  });

  if (!res.ok) {
    console.error("Failed to fetch WhatsApp config:", await res.text());
    return null;
  }

  const rows = (await res.json()) as WhatsAppConfig[];
  return rows[0] ?? null;
}

async function fetchDueBookings(now: Date, kind: ReminderKind): Promise<ReminderBooking[]> {
  const windowStart = new Date(now.getTime() + kind.minutesBefore * 60 * 1000);
  const windowEnd = new Date(now.getTime() + (kind.minutesBefore + 1) * 60 * 1000);
  const fromDate = localDateInZone(windowStart, TIME_ZONE);
  const toDate = localDateInZone(windowEnd, TIME_ZONE);

  const params = new URLSearchParams();
  params.set(
    "select",
    "id,booking_reference,customer_id,appointment_date,appointment_time,booking_status,reminder_24h_sent,reminder_sent,customers(name,mobile),doctors(doctor_name,mobile)",
  );
  params.set("and", `(appointment_date.gte.${fromDate},appointment_date.lte.${toDate})`);
  params.set("booking_status", `in.(${ACTIVE_STATUSES.join(",")})`);
  params.set(kind.sentField, "eq.false");
  params.set("order", "appointment_date.asc,appointment_time.asc");

  const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings?${params}`, {
    headers: restHeaders(),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch due bookings: ${await res.text()}`);
  }

  const rows = (await res.json()) as ReminderBooking[];
  const minMs = windowStart.getTime();
  const maxMs = windowEnd.getTime();

  return rows.filter((booking) => {
    const appointmentMs = toZonedEpochMs(
      booking.appointment_date,
      booking.appointment_time,
      TIME_ZONE,
    );
    return appointmentMs >= minMs && appointmentMs < maxMs;
  });
}

async function hasSentLog(bookingId: number, phone: string, message: string): Promise<boolean> {
  const params = new URLSearchParams();
  params.set("select", "id,message_body");
  params.set("booking_id", `eq.${bookingId}`);
  params.set("phone", `eq.${phone}`);
  params.set("status", "eq.sent");
  params.set("limit", "25");

  const res = await fetch(`${SUPABASE_URL}/rest/v1/whatsapp_logs?${params}`, {
    headers: restHeaders(),
  });

  if (!res.ok) {
    console.error("Failed to check WhatsApp reminder log:", await res.text());
    return false;
  }

  const rows = (await res.json()) as { message_body?: string | null }[];
  return rows.some((row) => row.message_body === message);
}

async function logWhatsApp(params: {
  bookingId: number;
  customerId: number;
  phone: string;
  message: string;
  status: "sent" | "failed";
  errorMessage?: string | null;
}): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/whatsapp_logs`, {
    method: "POST",
    headers: restHeaders(true),
    body: JSON.stringify({
      booking_id: params.bookingId,
      customer_id: params.customerId,
      phone: params.phone,
      message_body: params.message,
      status: params.status,
      error_message: params.errorMessage ?? null,
      created_at: new Date().toISOString(),
    }),
  });

  if (!res.ok) {
    console.error("Failed to insert WhatsApp log:", await res.text());
  }
}

async function sendWhatsApp(params: {
  config: WhatsAppConfig;
  bookingId: number;
  customerId: number;
  phone: string | null | undefined;
  message: string;
}): Promise<boolean> {
  if (!params.phone) return false;
  if (await hasSentLog(params.bookingId, params.phone, params.message)) {
    console.log(`Skipping duplicate reminder for booking ${params.bookingId}, phone ${params.phone}`);
    return true;
  }

  const chatId = toWhatsAppChatId(params.phone);
  if (!chatId) {
    await logWhatsApp({
      bookingId: params.bookingId,
      customerId: params.customerId,
      phone: params.phone,
      message: params.message,
      status: "failed",
      errorMessage: "Invalid WhatsApp phone number",
    });
    return false;
  }

  try {
    const res = await fetch(`${normalizeBaseUrl(params.config.base_url)}/api/sendText`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Api-Key": params.config.api_key.trim(),
      },
      body: JSON.stringify({
        session: params.config.session_name || "default",
        chatId,
        text: params.message,
      }),
    });

    if (!res.ok) {
      const error = await res.text();
      await logWhatsApp({
        bookingId: params.bookingId,
        customerId: params.customerId,
        phone: params.phone,
        message: params.message,
        status: "failed",
        errorMessage: error,
      });
      return false;
    }

    await logWhatsApp({
      bookingId: params.bookingId,
      customerId: params.customerId,
      phone: params.phone,
      message: params.message,
      status: "sent",
    });
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await logWhatsApp({
      bookingId: params.bookingId,
      customerId: params.customerId,
      phone: params.phone,
      message: params.message,
      status: "failed",
      errorMessage: message,
    });
    return false;
  }
}

async function claimReminder(bookingId: number, kind: ReminderKind): Promise<boolean> {
  const now = new Date().toISOString();
  const params = new URLSearchParams();
  params.set("id", `eq.${bookingId}`);
  params.set(kind.sentField, "eq.false");

  const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings?${params}`, {
    method: "PATCH",
    headers: { ...restHeaders(true), Prefer: "return=representation" },
    body: JSON.stringify({
      [kind.sentField]: true,
      [kind.sentAtField]: now,
      updated_at: now,
    }),
  });

  if (!res.ok) {
    console.error(`Failed to claim booking ${bookingId} ${kind.label} reminder:`, await res.text());
    return false;
  }

  const rows = (await res.json()) as unknown[];
  return Array.isArray(rows) && rows.length > 0;
}

async function resetReminderClaim(bookingId: number, kind: ReminderKind): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings?id=eq.${bookingId}`, {
    method: "PATCH",
    headers: { ...restHeaders(true), Prefer: "return=minimal" },
    body: JSON.stringify({
      [kind.sentField]: false,
      [kind.sentAtField]: null,
      updated_at: new Date().toISOString(),
    }),
  });

  if (!res.ok) {
    console.error(`Failed to reset booking ${bookingId} ${kind.label} reminder claim:`, await res.text());
  }
}

Deno.serve(async () => {
  const startedAt = new Date();

  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResponse(
        { success: false, error: "Missing Supabase Edge Function environment variables" },
        500,
      );
    }

    const config = await fetchWhatsAppConfig();
    if (!config) {
      return jsonResponse({ success: true, processed: 0, message: "WhatsApp is not configured" });
    }

    let processed = 0;
    let sent = 0;
    let failed = 0;

    for (const kind of REMINDER_KINDS) {
      const dueBookings = await fetchDueBookings(startedAt, kind);
      processed += dueBookings.length;
      console.log(`Found ${dueBookings.length} booking(s) due for ${kind.label} WhatsApp reminders`);

      for (const booking of dueBookings) {
        try {
          const claimed = await claimReminder(booking.id, kind);
          if (!claimed) {
            console.log(`Skipping booking ${booking.id}; ${kind.label} reminder already claimed`);
            continue;
          }

          const appointmentMs = toZonedEpochMs(
            booking.appointment_date,
            booking.appointment_time,
            TIME_ZONE,
          );
          const appointmentTime = formatAppointmentTime(appointmentMs, TIME_ZONE);
          const patientName = (booking.customers?.name || "Patient").trim();
          const doctorName = doctorLabel(booking.doctors?.doctor_name || "Doctor");
          const is24Hour = kind.minutesBefore === 24 * 60;

          const patientMessage = is24Hour
            ? `Reminder: Hi ${patientName}, your appointment with Dr. ${doctorName} is scheduled at ${appointmentTime} tomorrow. Please be available.`
            : `Reminder: Hi ${patientName}, your appointment with Dr. ${doctorName} is scheduled at ${appointmentTime}. Please be available.`;
          const doctorMessage = is24Hour
            ? `Reminder: Dr. ${doctorName}, you have an appointment with ${patientName} at ${appointmentTime} tomorrow.`
            : `Reminder: Dr. ${doctorName}, you have an appointment with ${patientName} at ${appointmentTime} in 30 minutes.`;

          const patientOk = await sendWhatsApp({
            config,
            bookingId: booking.id,
            customerId: booking.customer_id,
            phone: booking.customers?.mobile,
            message: patientMessage,
          });

          const doctorOk = await sendWhatsApp({
            config,
            bookingId: booking.id,
            customerId: booking.customer_id,
            phone: booking.doctors?.mobile,
            message: doctorMessage,
          });

          if (patientOk && doctorOk) {
            sent += 1;
          } else {
            failed += 1;
            await resetReminderClaim(booking.id, kind);
            console.error(
              `${kind.label} reminder incomplete for booking ${booking.id}: patientOk=${patientOk}, doctorOk=${doctorOk}`,
            );
          }
        } catch (error) {
          failed += 1;
          console.error(`${kind.label} reminder processing failed for booking ${booking.id}:`, error);
        }
      }
    }

    return jsonResponse({
      success: true,
      processed,
      sent,
      failed,
      timezone: TIME_ZONE,
      started_at: startedAt.toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Appointment WhatsApp reminder function failed:", message);
    return jsonResponse({ success: false, error: message }, 500);
  }
});
