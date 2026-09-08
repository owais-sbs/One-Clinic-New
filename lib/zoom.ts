import dns from "dns";
dns.setDefaultResultOrder("ipv4first");

export type CreateZoomMeetingInput = {
  topic: string;
  agenda?: string;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm:ss
  endTime: string; // HH:mm:ss
  timezone?: string; // e.g. "Asia/Kolkata"
  durationMinutes?: number;
  inviteeEmails?: string[];
  hostEmail?: string; // If set, we will try to create the meeting under this Zoom user's mailbox.
  alternativeHostEmails?: string[]; // Emails added as alternative hosts (co-host / can start meeting).
};

type ZoomCreateMeetingResult = {
  joinUrl: string;
  meetingId?: string | number;
};

/** YYYY-MM-DD from booking / API (strips ISO datetime prefix if present). */
export function normalizeDateForZoom(raw: string): string {
  const d = (raw || "").trim();
  if (!d) return d;
  if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
  return d;
}

/**
 * HH:mm:ss in the clinic timezone — same wall time as the slot picker / bookings table.
 * Accepts Postgres `time`, `HH:mm`, or accidental ISO fragments (`...T09:00:00`).
 */
export function normalizeTimeForZoom(raw: string): string {
  const t = (raw || "").trim();
  if (!t) return "00:00:00";
  let s = t;
  if (s.includes("T")) {
    const afterT = s.split("T")[1] || "";
    s = afterT.replace(/[Zz].*$/, "").replace(/[+-]\d{2}:?\d{2}$/, "").trim();
  }
  s = s.split(".")[0].trim();
  const parts = s.split(":").map((p) => p.trim());
  if (parts.length < 2) return "00:00:00";
  const h = Math.min(23, Math.max(0, parseInt(parts[0], 10) || 0));
  const m = Math.min(59, Math.max(0, parseInt(parts[1], 10) || 0));
  const sec =
    parts[2] !== undefined && parts[2] !== ""
      ? Math.min(59, Math.max(0, parseInt(parts[2], 10) || 0))
      : 0;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function parseTimeToSeconds(hhmmss: string): number | null {
  const parts = hhmmss.split(":").map((p) => Number(p));
  if (parts.length < 2) return null;
  const [h, m, s = 0] = parts;
  if (!Number.isFinite(h) || !Number.isFinite(m) || !Number.isFinite(s)) return null;
  return h * 3600 + m * 60 + s;
}

function durationMinutesFromTimes(startTime: string, endTime: string): number | null {
  const startSeconds = parseTimeToSeconds(normalizeTimeForZoom(startTime));
  const endSeconds = parseTimeToSeconds(normalizeTimeForZoom(endTime));
  if (startSeconds === null || endSeconds === null) return null;

  // If it crosses midnight, treat end as next day.
  const normalizedEnd = endSeconds <= startSeconds ? endSeconds + 24 * 3600 : endSeconds;
  const durationSeconds = normalizedEnd - startSeconds;
  const minutes = Math.round(durationSeconds / 60);
  return minutes > 0 ? minutes : null;
}
/**
 * Wraps global fetch to automatically retry on 429 Too Many Requests errors.
 * Implements exponential backoff with a maximum number of retries.
 */
async function fetchWithRetry(
  url: string,
  options?: RequestInit,
  maxRetries = 3,
  initialDelayMs = 1000,
): Promise<Response> {
  let attempt = 0;
  while (true) {
    const res = await fetch(url, options);
    if (res.status === 429 && attempt < maxRetries) {
      attempt++;
      const retryAfterHeader = res.headers.get("Retry-After");
      let delay = initialDelayMs * Math.pow(2, attempt - 1); // Exponential backoff: 1s, 2s, 4s...
      if (retryAfterHeader) {
        const parsedSeconds = parseInt(retryAfterHeader, 10);
        if (!isNaN(parsedSeconds)) {
          delay = parsedSeconds * 1000;
        }
      }
      console.warn(`[Zoom API] Hit 429 Rate Limit. Retrying attempt ${attempt}/${maxRetries} after ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }
    return res;
  }
}

export async function getZoomAccessToken(): Promise<string> {
  const accountId = process.env.ZOOM_ACCOUNT_ID;
  const clientId = process.env.ZOOM_CLIENT_ID;
  const clientSecret = process.env.ZOOM_CLIENT_SECRET;

  if (!accountId || !clientId || !clientSecret) {
    throw new Error("Missing Zoom OAuth env vars: ZOOM_ACCOUNT_ID/ZOOM_CLIENT_ID/ZOOM_CLIENT_SECRET");
  }

  // Zoom Server-to-Server OAuth (account_credentials)
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const tokenUrl = `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(accountId)}`;

  const res = await fetchWithRetry(tokenUrl, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Zoom token request failed (${res.status}): ${errText || res.statusText}`);
  }

  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("Zoom token response missing access_token");
  return json.access_token;
}

function isPlaceholderZoomUserId(value: string): boolean {
  const v = value.trim().toLowerCase();
  // Common placeholder patterns
  return (
    v.length === 0 ||
    v.includes("your-") ||
    v.includes("your_") ||
    v.includes("change") ||
    v.includes("placeholder")
  );
}

async function getZoomUserId(accessToken: string, desiredHostEmail?: string): Promise<string> {
  const fromEnv = process.env.ZOOM_USER_ID?.trim();
  if (fromEnv && !isPlaceholderZoomUserId(fromEnv)) return fromEnv;

  const desired = (desiredHostEmail || "").trim().toLowerCase();
  if (desired) {
    // Attempt direct email lookup first for efficiency and reliability
    const directRes = await fetchWithRetry(
      `https://api.zoom.us/v2/users/${encodeURIComponent(desired)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
    if (directRes.status === 429) {
      const errText = await directRes.text().catch(() => "");
      throw new Error(`Zoom API rate limit hit (429): ${errText || "Too Many Requests"}`);
    }
    if (directRes.ok) {
      const j = (await directRes.json()) as { id?: string };
      if (j.id) return j.id;
    }
  }

  // Auto-discovery list fallback (only if no desiredHostEmail was found directly, or if desired was not provided):
  const listUsersUrl = `https://api.zoom.us/v2/users?status=active&page_size=30&include_fields=email`;

  const res = await fetchWithRetry(listUsersUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 429) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Zoom API rate limit hit (429): ${errText || "Too Many Requests"}`);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Zoom list users failed (${res.status}): ${errText || res.statusText}`,
    );
  }

  const json = (await res.json()) as { users?: Array<{ id?: string; email?: string }> };
  const users = json.users || [];
  if (desired) {
    const match = users.find((u) => (u.email || "").toLowerCase() === desired && u.id);
    if (match?.id) return match.id;
    throw new Error(`Zoom host user not found for email=${desired}. Add this email as a Zoom user in the same Zoom account, then try again.`);
  }

  const first = users[0]?.id;
  if (!first) throw new Error("Zoom list users returned no users");
  return first;
}

export async function createZoomMeeting(input: CreateZoomMeetingInput): Promise<ZoomCreateMeetingResult> {
  const accessToken = await getZoomAccessToken();
  const userId = await getZoomUserId(accessToken, input.hostEmail);

  const timezone = input.timezone || process.env.ZOOM_TIMEZONE || "Asia/Kolkata";

  const startDateNorm = normalizeDateForZoom(input.startDate);
  const startTimeNorm = normalizeTimeForZoom(input.startTime);
  const endTimeNorm = normalizeTimeForZoom(input.endTime);

  const durationMinutes =
    input.durationMinutes ??
    durationMinutesFromTimes(startTimeNorm, endTimeNorm) ??
    undefined;

  // Zoom scheduled meetings: local start_time for the given IANA timezone (no Z suffix).
  const start_time = `${startDateNorm}T${startTimeNorm}`;

  const rawDuration =
    durationMinutes && Number.isFinite(durationMinutes) ? durationMinutes : 30;
  // Zoom requires at least 1 minute; cap defensively.
  const duration = Math.max(1, Math.min(rawDuration, 24 * 60));

  const agenda =
    input.agenda ??
    `Scheduled visit: ${startDateNorm} ${startTimeNorm}–${endTimeNorm} (${timezone})`;

  const hostMeetingsUrl = `https://api.zoom.us/v2/users/${encodeURIComponent(userId)}/meetings`;

  const buildBody = (withAlternativeHosts: boolean) => {
    return {
      topic: input.topic,
      agenda,
      type: 2, // Scheduled meeting
      start_time,
      duration,
      timezone,
      settings: {
        // Anyone with the link can join without a waiting room or host admission.
        join_before_host: true,
        jbh_time: 0,
        host_video: false,
        participant_video: false,
        waiting_room: false,
        mute_upon_entry: true,
        watermark: false,
        ...(withAlternativeHosts &&
        input.alternativeHostEmails &&
        input.alternativeHostEmails.length > 0
          ? {
              alternative_hosts: input.alternativeHostEmails
                .filter((e) => (e || "").trim().length > 0)
                .join(","),
            }
          : {}),
        ...(input.inviteeEmails && input.inviteeEmails.length > 0
          ? {
              meeting_invitees: input.inviteeEmails
                .filter((e) => (e || "").trim().length > 0)
                .map((email) => ({ email })),
            }
          : {}),
      },
    };
  };

  async function create(withAlternativeHosts: boolean) {
    const body = buildBody(withAlternativeHosts);
    const res = await fetchWithRetry(hostMeetingsUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (contentType.includes("application/json")) {
        const json = (await res.json().catch(() => null)) as
          | { code?: number; message?: string }
          | null;
        const code = json?.code;
        const message = json?.message || json?.message || res.statusText;
        return { ok: false as const, code, message };
      }
      const errText = await res.text().catch(() => "");
      return { ok: false as const, code: null as number | null, message: errText || res.statusText };
    }
    const json = (await res.json()) as { join_url?: string; id?: string | number };
    if (!json.join_url) {
      return { ok: false as const, code: null as number | null, message: "Zoom meeting response missing join_url" };
    }
    return {
      ok: true as const,
      joinUrl: json.join_url,
      meetingId: json.id,
    };
  }

  const wantsAltHosts =
    !!input.alternativeHostEmails && input.alternativeHostEmails.filter((e) => (e || "").trim().length > 0).length > 0;

  if (!wantsAltHosts) {
    const attempt = await create(false);
    if (attempt.ok) return { joinUrl: attempt.joinUrl, meetingId: attempt.meetingId };
    throw new Error(`Zoom meeting create failed (${attempt.code ?? "unknown"}): ${attempt.message}`);
  }

  // Try with alternative hosts first; if Zoom says alternative host can't be selected, retry without it.
  const firstAttempt = await create(true);
  if (firstAttempt.ok) return { joinUrl: firstAttempt.joinUrl, meetingId: firstAttempt.meetingId };

  const altHostProblem =
    firstAttempt.code === 1114 || String(firstAttempt.message || "").toLowerCase().includes("alternative host");
  if (altHostProblem) {
    console.warn(
      `Zoom alternative host assignment failed (${firstAttempt.code}): ${firstAttempt.message}. Retrying without alternative_hosts.`,
    );
    const secondAttempt = await create(false);
    if (secondAttempt.ok) return { joinUrl: secondAttempt.joinUrl, meetingId: secondAttempt.meetingId };
    throw new Error(`Zoom meeting create failed (retry without alternative_hosts): ${secondAttempt.message}`);
  }

  throw new Error(`Zoom meeting create failed (${firstAttempt.code ?? "unknown"}): ${firstAttempt.message}`);
}

export type ZoomUserLookup = {
  id: string;
  status: string;
  email?: string;
};

/**
 * Finds a Zoom user by email across common statuses (active, pending, inactive).
 * 1) GET /users/{userId} — Zoom accepts the user's email as userId (most reliable).
 * 2) Optional list query by email.
 * 3) Paginated list per status using next_page_token (and page_number fallback).
 */
export async function findZoomUserByEmailAllStatuses(
  desiredEmail: string,
): Promise<ZoomUserLookup | null> {
  const accessToken = await getZoomAccessToken();
  const trimmed = (desiredEmail || "").trim();
  if (!trimmed) return null;
  const email = trimmed.toLowerCase();

  // 1) Zoom: GET /users/{userId} — userId may be the user's email address.
  // This is direct, extremely fast, and supports active, pending, and inactive users.
  const directRes = await fetchWithRetry(
    `https://api.zoom.us/v2/users/${encodeURIComponent(trimmed)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (directRes.status === 429) {
    const errText = await directRes.text().catch(() => "");
    throw new Error(`Zoom API rate limit hit (429): ${errText || "Too Many Requests"}`);
  }

  if (directRes.ok) {
    const j = (await directRes.json()) as {
      id?: string;
      email?: string;
      status?: string;
    };
    if (j.id) {
      return {
        id: j.id,
        status: (j.status || "unknown").toLowerCase(),
        email: j.email,
      };
    }
  }

  // 2) Optional email query filter fallback for specific statuses.
  // We query GET /users with the email filter for "active", "pending", and "inactive" statuses.
  // This is targeted, avoiding full list pagination.
  for (const status of ["active", "pending", "inactive"] as const) {
    const url = `https://api.zoom.us/v2/users?status=${status}&email=${encodeURIComponent(trimmed)}&page_size=10`;
    const res = await fetchWithRetry(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (res.status === 429) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Zoom API rate limit hit (429): ${errText || "Too Many Requests"}`);
    }

    if (!res.ok) continue;

    const json = (await res.json()) as {
      users?: Array<{ id?: string; email?: string; status?: string }>;
    };
    const users = json.users || [];
    const match = users.find((u) => (u.email || "").toLowerCase() === email && u.id);
    if (match?.id) {
      return {
        id: match.id,
        status: (match.status || status).toLowerCase(),
        email: match.email,
      };
    }
  }

  return null;
}

/** Zoom user id for an **active** user with this email (meeting host). Uses same lookup as invitation resend. */
export async function findZoomUserIdByEmail(desiredEmail: string): Promise<string | null> {
  const u = await findZoomUserByEmailAllStatuses(desiredEmail);
  if (!u) return null;
  return u.status === "active" ? u.id : null;
}

function parseZoomDoctorDisplayName(fullName: string): { firstName: string; lastName: string } {
  const cleaned = (fullName || "")
    .replace(/\b(dr|dr\.|doctor|prof|prof\.)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return { firstName: "Doctor", lastName: "" };
  const parts = cleaned.split(" ");
  const firstName = parts[0] || "Doctor";
  const lastName = parts.slice(1).join(" ").trim();
  return { firstName, lastName: lastName || "" };
}

/**
 * Removes a Zoom user from the account (pending or inactive). Tries `delete`, then `disassociate`.
 * See Zoom DELETE /users/{userId}.
 */
export async function removeZoomUserFromAccount(
  zoomUserId: string,
): Promise<{ ok: true } | { ok: false; error: string; status?: number }> {
  const accessToken = await getZoomAccessToken();
  for (const action of ["delete", "disassociate"] as const) {
    const url = `https://api.zoom.us/v2/users/${encodeURIComponent(zoomUserId)}?action=${action}`;
    const res = await fetchWithRetry(url, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    // 404: user already removed from account (safe to proceed with recreate).
    if (res.ok || res.status === 204 || res.status === 404) {
      return { ok: true };
    }
    const errText = await res.text().catch(() => "");
    if (action === "disassociate") {
      return {
        ok: false,
        status: res.status,
        error: errText || res.statusText || "Zoom delete/disassociate user failed",
      };
    }
  }
  return { ok: false, error: "Zoom delete user failed" };
}

function extractZoomHttpsUrls(...payloads: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const re = /https:\/\/[^\s"'<>]+/g;
  for (const p of payloads) {
    if (p === undefined || p === null) continue;
    const s = typeof p === "string" ? p : JSON.stringify(p);
    const matches = s.match(re);
    if (!matches) continue;
    for (const raw of matches) {
      const url = raw.replace(/[,.;)]+$/, "");
      if (!/zoom\.(us|com)/i.test(url)) continue;
      if (seen.has(url)) continue;
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}

async function fetchZoomUserPayload(
  accessToken: string,
  userId: string,
): Promise<Record<string, unknown> | null> {
  const res = await fetchWithRetry(`https://api.zoom.us/v2/users/${encodeURIComponent(userId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) return null;
  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

async function createZoomAccountInviteUser(
  accessToken: string,
  email: string,
  firstName: string,
  lastName: string,
): Promise<
  | { ok: true; id: string; responseBody: Record<string, unknown> }
  | { ok: false; error: string; status?: number }
> {
  const zoomUserCreateAction = (process.env.ZOOM_USER_CREATE_ACTION || "create").trim();
  const zoomUserCreateTypeRaw = process.env.ZOOM_USER_CREATE_TYPE || "1";
  const zoomUserCreateType = Number(zoomUserCreateTypeRaw);
  if (!Number.isFinite(zoomUserCreateType) || zoomUserCreateType < 1 || zoomUserCreateType > 3) {
    return {
      ok: false,
      error: `Invalid ZOOM_USER_CREATE_TYPE: ${zoomUserCreateTypeRaw}`,
    };
  }

  const createRes = await fetchWithRetry("https://api.zoom.us/v2/users", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: zoomUserCreateAction,
      user_info: {
        email,
        type: zoomUserCreateType,
        first_name: firstName,
        last_name: lastName,
      },
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => "");
    return {
      ok: false,
      status: createRes.status,
      error: errText || createRes.statusText || "Zoom user create failed",
    };
  }

  const createdJson = (await createRes.json().catch(() => ({}))) as Record<string, unknown>;
  const rawId = createdJson.id;
  const id = rawId != null ? String(rawId) : "";
  if (!id) {
    return { ok: false, error: "Zoom user create response missing id" };
  }
  return { ok: true, id, responseBody: createdJson };
}

/** Best-effort: attach doctor Zoom user as assistant to ZOOM_HOST_EMAIL (same as ensure route). */
async function attachZoomDoctorAssistantIfConfigured(
  accessToken: string,
  zoomUserId: string,
  email: string,
): Promise<void> {
  const shouldAttach =
    (process.env.ZOOM_ATTACH_DOCTOR_AS_ASSISTANT || "true").trim().toLowerCase() === "true";
  const hostEmail = process.env.ZOOM_HOST_EMAIL?.trim();
  if (!shouldAttach || !hostEmail) return;

  try {
    const adminUserId = await findZoomUserIdByEmail(hostEmail);
    if (!adminUserId) {
      console.error(
        `Zoom assistant attach skipped: admin host user not found for email=${hostEmail}`,
      );
      return;
    }
    const assistRes = await fetchWithRetry(
      `https://api.zoom.us/v2/users/${encodeURIComponent(adminUserId)}/assistants`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assistants: [{ id: zoomUserId, email }],
        }),
      },
    );
    if (!assistRes.ok) {
      const errText = await assistRes.text().catch(() => "");
      console.error(
        `Failed attaching doctor as assistant (${assistRes.status}): ${errText || assistRes.statusText}`,
      );
    }
  } catch {
    console.error("Zoom assistant attach failed unexpectedly (non-blocking).");
  }
}

export type ZoomInviteHints = {
  /** Any https://…zoom.us/… links returned by Zoom APIs (often empty). */
  zoom_links: string[];
  /** Human-readable instructions when email is missing or delayed. */
  note: string;
};

function buildZoomInviteHints(zoomLinks: string[]): ZoomInviteHints {
  return {
    zoom_links: zoomLinks.slice(0, 8),
    note:
      "Zoom normally emails from noreply@zoom.us — check Spam/Junk and “Promotions”. " +
      "If nothing arrives, open https://zoom.us/signin , choose “Forgot password”, and enter this same email address.",
  };
}

/**
 * POST /users + assistant attach — same behavior as `/api/zoom/users/ensure` when the user does not exist yet.
 */
async function createZoomUserFreshLikeEnsure(params: {
  email: string;
  doctorName: string;
}): Promise<
  | { ok: true; zoom_user_id: string; invite_hints: ZoomInviteHints }
  | { ok: false; error: string; status?: number }
> {
  const accessToken = await getZoomAccessToken();
  const { firstName, lastName } = parseZoomDoctorDisplayName(params.doctorName);
  const email = params.email.trim();

  const created = await createZoomAccountInviteUser(accessToken, email, firstName, lastName);
  if (!created.ok) {
    const err = created as { error: string; status?: number };
    return { ok: false, error: err.error, status: err.status };
  }

  const getPayload = await fetchZoomUserPayload(accessToken, created.id);
  const zoomLinks = extractZoomHttpsUrls(created.responseBody, getPayload);

  await attachZoomDoctorAssistantIfConfigured(accessToken, created.id, email);

  return {
    ok: true,
    zoom_user_id: created.id,
    invite_hints: buildZoomInviteHints(zoomLinks),
  };
}

/**
 * Zoom does not expose a reliable `resend_invitation` REST endpoint for many accounts (returns 2300).
 * For pending/inactive users we remove the Zoom user and create them again — Zoom may send an activation email.
 * Requires `user:write:admin` (and related user scopes).
 */
export async function recreateZoomPendingUserInvite(params: {
  zoomUserId: string;
  email: string;
  doctorName: string;
}): Promise<
  | { ok: true; zoom_user_id: string; method: "recreate"; invite_hints: ZoomInviteHints }
  | { ok: false; error: string; status?: number }
> {
  const email = params.email.trim();

  const removed = await removeZoomUserFromAccount(params.zoomUserId);
  if (!removed.ok) {
    const err = removed as { error: string; status?: number };
    return { ok: false, error: err.error, status: err.status };
  }

  const fresh = await createZoomUserFreshLikeEnsure({
    email,
    doctorName: params.doctorName,
  });
  if (!fresh.ok) {
    const err = fresh as { error: string; status?: number };
    return { ok: false, error: err.error, status: err.status };
  }

  return {
    ok: true,
    zoom_user_id: fresh.zoom_user_id,
    method: "recreate",
    invite_hints: fresh.invite_hints,
  };
}

/**
 * One-shot provisioning for admin "Resend Zoom invite": matches `/api/zoom/users/ensure`.
 * - Active → already_active
 * - Pending/inactive → remove + recreate (fresh invite email)
 * - Not found → create user (same as ensure when `findZoomUserIdByEmail` is empty)
 */
export async function provisionZoomUserForDoctorEmail(params: {
  email: string;
  doctorName: string;
}): Promise<
  | { ok: true; outcome: "already_active"; zoom_user_id: string }
  | { ok: true; outcome: "created"; zoom_user_id: string; invite_hints: ZoomInviteHints }
  | { ok: true; outcome: "recreated"; zoom_user_id: string; invite_hints: ZoomInviteHints }
  | { ok: false; error: string; status?: number }
> {
  const email = params.email.trim();
  const existing = await findZoomUserByEmailAllStatuses(email);

  if (existing?.status === "active") {
    return { ok: true, outcome: "already_active", zoom_user_id: existing.id };
  }

  if (existing && (existing.status === "pending" || existing.status === "inactive")) {
    const r = await recreateZoomPendingUserInvite({
      zoomUserId: existing.id,
      email,
      doctorName: params.doctorName,
    });
    if (!r.ok) {
      const err = r as { error: string; status?: number };
      return { ok: false, error: err.error, status: err.status };
    }
    return {
      ok: true,
      outcome: "recreated",
      zoom_user_id: r.zoom_user_id,
      invite_hints: r.invite_hints,
    };
  }

  const fresh = await createZoomUserFreshLikeEnsure({
    email,
    doctorName: params.doctorName,
  });
  if (!fresh.ok) {
    const err = fresh as { error: string; status?: number };
    return { ok: false, error: err.error, status: err.status };
  }
  return {
    ok: true,
    outcome: "created",
    zoom_user_id: fresh.zoom_user_id,
    invite_hints: fresh.invite_hints,
  };
}

