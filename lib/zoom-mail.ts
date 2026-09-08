import { createHash } from "crypto";

type SendZoomMailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  from: string; // Zoom Mail mailbox email
};

function base64UrlEncode(raw: string): string {
  return Buffer.from(raw)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function sanitizeEmail(value: string): string {
  return (value || "").trim();
}

function buildRawEmailMessage(params: {
  from: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
}): string {
  const from = sanitizeEmail(params.from);
  const to = sanitizeEmail(params.to);
  const subject = (params.subject || "").replace(/\r?\n/g, " ").trim();
  const text = params.text || "";
  const html = params.html;

  // Minimal RFC2822. Zoom Mail API accepts RFC2822 in `raw`.
  if (html) {
    const boundary = `b_${Date.now()}_${createHash("sha1").update(from).digest("hex").slice(0, 8)}`;
    return [
      `From: ${from}`,
      `To: ${to}`,
      `Subject: ${subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      ``,
      `--${boundary}`,
      `Content-Type: text/plain; charset="UTF-8"`,
      ``,
      text,
      ``,
      `--${boundary}`,
      `Content-Type: text/html; charset="UTF-8"`,
      ``,
      html,
      ``,
      `--${boundary}--`,
      ``,
    ].join("\r\n");
  }

  return [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/plain; charset="UTF-8"`,
    ``,
    text,
    ``,
  ].join("\r\n");
}

async function getZoomMailAccessToken(): Promise<string> {
  const accountId = process.env.ZOOM_ACCOUNT_ID;
  const clientId = process.env.ZOOM_CLIENT_ID;
  const clientSecret = process.env.ZOOM_CLIENT_SECRET;

  if (!accountId || !clientId || !clientSecret) {
    throw new Error("Missing Zoom OAuth env vars for Zoom Mail");
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const tokenUrl = `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(accountId)}`;

  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Zoom Mail token request failed (${res.status}): ${errText || res.statusText}`);
  }

  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("Zoom Mail token response missing access_token");
  return json.access_token;
}

export async function sendZoomMailEmail(input: SendZoomMailInput): Promise<{ ok: boolean; error?: string; response?: unknown }> {
  try {
    const token = await getZoomMailAccessToken();

    const from = sanitizeEmail(input.from);
    if (!from) return { ok: false, error: "Missing Zoom Mail sender mailbox email (ZOOM_MAIL_FROM)" };

    const rawEmail = buildRawEmailMessage({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });

    const raw = base64UrlEncode(rawEmail);

    const url = `https://api.zoom.us/v2/emails/mailboxes/${encodeURIComponent(from)}/messages/send`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { ok: false, error: `Zoom Mail send failed (${res.status}): ${errText || res.statusText}` };
    }

    const json = await res.json().catch(() => null);
    return { ok: true, response: json };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: message };
  }
}

