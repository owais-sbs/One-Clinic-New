import { WhatsAppClient } from "./whatsapp-client";
import {
  fetchWhatsAppConfigRow,
  sanitizeWhatsAppConfigForClient,
  getResolvedWhatsAppCredentials,
} from "@/lib/whatsapp-settings";
import { wahaGetSession } from "@/lib/waha";

export const dynamic = "force-dynamic";

export default async function WhatsAppAdminPage() {
  const row = await fetchWhatsAppConfigRow();
  const safe = sanitizeWhatsAppConfigForClient(row);

  let initialStatus = "Unknown";
  const creds = await getResolvedWhatsAppCredentials();
  if (creds) {
    const session = await wahaGetSession(
      creds.base_url,
      creds.api_key,
      creds.session_name,
    );
    if (session.ok && session.session) {
      initialStatus = String(session.session.status ?? "connected");
    }
  }

  return <WhatsAppClient initialSafe={safe} initialStatus={initialStatus} />;
}
