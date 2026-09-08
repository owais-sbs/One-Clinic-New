export interface WahaSessionInfo {
  name?: string;
  status?: string;
}

function authHeaders(apiKey: string) {
  const key = (apiKey || "").trim();
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    // WAHA docs use X-Api-Key. Keep this authoritative.
    "X-Api-Key": key,
  };
}

function normalizeBase(baseUrl: string) {
  return (baseUrl || "").trim().replace(/\/+$/, "");
}

export function toWhatsAppChatId(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  return `${digits}@c.us`;
}

export async function wahaStartSession(baseUrl: string, apiKey: string, sessionName: string) {
  try {
    // WAHA docs: create/start via POST /api/sessions
    const createRes = await fetch(`${normalizeBase(baseUrl)}/api/sessions`, {
      method: "POST",
      headers: authHeaders(apiKey),
      body: JSON.stringify({ name: sessionName }),
    });

    if (createRes.ok) return { ok: true as const };

    const createErrText = await createRes.text();
    const alreadyExists =
      createRes.status === 409 ||
      createErrText.toLowerCase().includes("already") ||
      createErrText.toLowerCase().includes("exists");

    // If session exists, try documented start endpoint.
    if (alreadyExists) {
      const startRes = await fetch(
        `${normalizeBase(baseUrl)}/api/sessions/${encodeURIComponent(sessionName)}/start`,
        {
          method: "POST",
          headers: authHeaders(apiKey),
        }
      );
      if (startRes.ok) return { ok: true as const };
      // Legacy fallback for older WAHA builds.
      const legacyStart = await fetch(`${normalizeBase(baseUrl)}/api/sessions/start`, {
        method: "POST",
        headers: authHeaders(apiKey),
        body: JSON.stringify({ name: sessionName }),
      });
      if (legacyStart.ok) return { ok: true as const };
      return { ok: false as const, error: await legacyStart.text() };
    }

    return { ok: false as const, error: createErrText };
  } catch (error: any) {
    return { ok: false as const, error: error?.message || "Failed to start session" };
  }
}

export async function wahaRestartSession(baseUrl: string, apiKey: string, sessionName: string) {
  try {
    // Newer WAHA route
    const res = await fetch(`${normalizeBase(baseUrl)}/api/sessions/${encodeURIComponent(sessionName)}/restart`, {
      method: "POST",
      headers: authHeaders(apiKey),
    });
    if (res.ok) return { ok: true as const };

    // Legacy fallback
    const legacy = await fetch(`${normalizeBase(baseUrl)}/api/sessions/restart`, {
      method: "POST",
      headers: authHeaders(apiKey),
      body: JSON.stringify({ name: sessionName }),
    });
    if (!legacy.ok) return { ok: false as const, error: await legacy.text() };
    return { ok: true as const };
  } catch (error: any) {
    return { ok: false as const, error: error?.message || "Failed to restart session" };
  }
}

export async function wahaGetSession(baseUrl: string, apiKey: string, sessionName: string) {
  try {
    const res = await fetch(`${normalizeBase(baseUrl)}/api/sessions/${encodeURIComponent(sessionName)}`, {
      method: "GET",
      headers: authHeaders(apiKey),
    });
    if (!res.ok) return { ok: false as const, error: await res.text() };
    const session = (await res.json()) as WahaSessionInfo;
    return { ok: true as const, session };
  } catch (error: any) {
    return { ok: false as const, error: error?.message || "Failed to fetch session status" };
  }
}

export async function wahaScreenshot(baseUrl: string, apiKey: string, sessionName: string) {
  try {
    let res = await fetch(`${normalizeBase(baseUrl)}/api/${encodeURIComponent(sessionName)}/auth/qr`, {
      method: "GET",
      headers: authHeaders(apiKey),
    });
    if (!res.ok) {
      // Fallback route used in some installations.
      res = await fetch(`${normalizeBase(baseUrl)}/api/sessions/${encodeURIComponent(sessionName)}/auth/qr`, {
        method: "GET",
        headers: authHeaders(apiKey),
      });
    }
    if (!res.ok) return { ok: false as const, error: await res.text() };
    const contentType = (res.headers.get("content-type") || "").toLowerCase();

    // Some WAHA setups return JSON: { mimetype: "image/png", data: "<base64>" }
    if (contentType.includes("application/json")) {
      const payload = await res.json();
      const payloadData = payload?.data;
      const payloadMime = payload?.mimetype || "image/png";

      if (typeof payloadData === "string" && payloadData.startsWith("data:")) {
        // data URL format
        const match = payloadData.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          return { ok: true as const, data: match[2], mimetype: match[1] };
        }
      }

      if (typeof payloadData === "string" && payloadData.length > 0) {
        // raw base64 format
        return { ok: true as const, data: payloadData, mimetype: payloadMime };
      }

      return { ok: false as const, error: "WAHA QR response missing image data" };
    }

    // Binary image response fallback
    const buffer = await res.arrayBuffer();
    const b64 = Buffer.from(buffer).toString("base64");
    const imageType = contentType || "image/png";
    return { ok: true as const, data: b64, mimetype: imageType };
  } catch (error: any) {
    return { ok: false as const, error: error?.message || "Failed to fetch QR image" };
  }
}

export async function wahaSendText(
  baseUrl: string,
  apiKey: string,
  sessionName: string,
  chatId: string,
  text: string
) {
  try {
    const res = await fetch(`${normalizeBase(baseUrl)}/api/sendText`, {
      method: "POST",
      headers: authHeaders(apiKey),
      body: JSON.stringify({
        session: sessionName,
        chatId,
        text,
      }),
    });
    if (!res.ok) return { ok: false as const, error: await res.text() };
    return { ok: true as const };
  } catch (error: any) {
    return { ok: false as const, error: error?.message || "Failed to send WhatsApp message" };
  }
}

export async function wahaSendFileByUrl(
  baseUrl: string,
  apiKey: string,
  sessionName: string,
  chatId: string,
  fileUrl: string,
  caption?: string,
  fileOptions?: { mimetype?: string; filename?: string }
) {
  try {
    const payload = {
      session: sessionName,
      chatId,
      file: {
        mimetype: fileOptions?.mimetype || "application/octet-stream",
        filename: fileOptions?.filename || "attachment",
        url: fileUrl,
      },
      caption: caption || "",
    };

    // Common WAHA endpoint
    let res = await fetch(`${normalizeBase(baseUrl)}/api/sendFile`, {
      method: "POST",
      headers: authHeaders(apiKey),
      body: JSON.stringify(payload),
    });

    // Fallback for instances exposing /api/sendMedia
    if (!res.ok) {
      res = await fetch(`${normalizeBase(baseUrl)}/api/sendMedia`, {
        method: "POST",
        headers: authHeaders(apiKey),
        body: JSON.stringify(payload),
      });
    }

    if (!res.ok) return { ok: false as const, error: await res.text() };
    return { ok: true as const };
  } catch (error: any) {
    return { ok: false as const, error: error?.message || "Failed to send WhatsApp file" };
  }
}
