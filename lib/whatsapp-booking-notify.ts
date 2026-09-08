import { wahaSendText, toWhatsAppChatId } from "@/lib/waha";
import {
  fetchWhatsAppConfigRow,
  getResolvedWhatsAppCredentials,
} from "@/lib/whatsapp-settings";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function writeHeaders(): Record<string, string> {
  return {
    apikey: supabaseAnonKey || "",
    Authorization: `Bearer ${supabaseAnonKey}`,
    "Content-Type": "application/json",
    "Accept-Profile": "doctor_booking_system",
    "Content-Profile": "doctor_booking_system",
  };
}

export type NotifyPatientWhatsAppParams = {
  bookingId: number;
  customerId: number;
  phone: string | null | undefined;
  message: string;
};

export type NotifyWhatsAppTextParams = {
  bookingId?: number | null;
  customerId?: number | null;
  phone: string | null | undefined;
  message: string;
};

/**
 * Sends a WhatsApp text to the patient when WAHA is configured and enabled.
 * Writes to whatsapp_logs. Errors are logged and not thrown.
 */
export async function notifyWhatsAppText(
  params: NotifyWhatsAppTextParams,
): Promise<void> {
  if (!supabaseUrl || !supabaseAnonKey) return;
  try {
    const row = await fetchWhatsAppConfigRow();
    if (row?.is_enabled === false) return;
    const creds = await getResolvedWhatsAppCredentials();
    if (!creds) return;
    const chatId = toWhatsAppChatId(params.phone);
    if (!chatId) return;

    const sendResult = await wahaSendText(
      creds.base_url,
      creds.api_key,
      creds.session_name,
      chatId,
      params.message,
    );

    await fetch(`${supabaseUrl}/rest/v1/whatsapp_logs`, {
      method: "POST",
      headers: writeHeaders(),
      body: JSON.stringify({
        booking_id: params.bookingId ?? null,
        customer_id: params.customerId ?? null,
        phone: params.phone ?? null,
        message_body: params.message,
        status: sendResult.ok ? "sent" : "failed",
        error_message: sendResult.ok ? null : sendResult.error,
        created_at: new Date().toISOString(),
      }),
    });
  } catch (e: unknown) {
    console.error("notifyWhatsAppText failed:", e);
  }
}

export async function notifyPatientWhatsApp(
  params: NotifyPatientWhatsAppParams,
): Promise<void> {
  await notifyWhatsAppText({
    bookingId: params.bookingId,
    customerId: params.customerId,
    phone: params.phone,
    message: params.message,
  });
}
