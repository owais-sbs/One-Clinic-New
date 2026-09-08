export const RESCHEDULE_META_PREFIX = "__RESCHEDULE_META__:";

export type RescheduleRequestMeta = {
  requested_at: string;
  requested_date: string | null;
  requested_time: string | null;
  current_date: string | null;
  current_time: string | null;
  reason: string | null;
};

export type ApprovedRescheduleMeta = {
  previous_date: string | null;
  previous_time: string | null;
  current_date: string | null;
  current_time: string | null;
  approved_at: string;
  changed_by: string | null;
  reason: string | null;
};

export type BookingRescheduleMeta = {
  request?: RescheduleRequestMeta | null;
  lastApproved?: ApprovedRescheduleMeta | null;
};

export type BookingRescheduleLog = {
  id?: number;
  booking_id?: number;
  old_date: string | null;
  old_time: string | null;
  new_date: string | null;
  new_time: string | null;
  changed_by?: string | null;
  reason?: string | null;
  created_at: string;
};

export function serializeRescheduleMeta(meta: BookingRescheduleMeta): string {
  return `${RESCHEDULE_META_PREFIX}${JSON.stringify(meta)}`;
}

export function parseRescheduleMeta(notes: string | null | undefined): BookingRescheduleMeta {
  if (!notes) return {};

  if (notes.startsWith(RESCHEDULE_META_PREFIX)) {
    try {
      const parsed = JSON.parse(notes.slice(RESCHEDULE_META_PREFIX.length));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  return parseLegacyNotes(notes);
}

function parseLegacyNotes(notes: string): BookingRescheduleMeta {
  const parts = notes.split("|").map((part) => part.trim());
  const request: RescheduleRequestMeta = {
    requested_at: "",
    requested_date: null,
    requested_time: null,
    current_date: null,
    current_time: null,
    reason: null,
  };

  for (const part of parts) {
    if (part.startsWith("Reason:")) {
      request.reason = part.replace("Reason:", "").trim() || null;
    }
    if (part.startsWith("Proposed Date:")) {
      request.requested_date = part.replace("Proposed Date:", "").trim() || null;
    }
    if (part.startsWith("Proposed Time:")) {
      request.requested_time = part.replace("Proposed Time:", "").trim() || null;
    }
  }

  if (!request.requested_date && !request.requested_time && !request.reason) {
    return {};
  }

  return { request };
}

export function getLatestApprovedRescheduleLog(
  logs: BookingRescheduleLog[] | null | undefined,
): BookingRescheduleLog | null {
  if (!logs?.length) return null;

  return [...logs].sort((a, b) => {
    const left = new Date(a.created_at).getTime();
    const right = new Date(b.created_at).getTime();
    return right - left;
  })[0];
}

export function formatDisplayDate(date: string | null | undefined): string | null {
  if (!date) return null;
  const value = new Date(`${date}T00:00:00`);
  if (Number.isNaN(value.getTime())) return date;
  return value.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDisplayTime(time: string | null | undefined): string | null {
  if (!time) return null;

  const normalized = normalizeTimeValue(time);
  const match = normalized.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return time;

  const hour = Number(match[1]);
  const minutes = match[2];
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

export function normalizeTimeValue(time: string | null | undefined): string | null {
  if (!time) return null;

  const trimmed = time.trim();
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampmMatch) {
    let hours = Number(ampmMatch[1]);
    const minutes = ampmMatch[2];
    const period = ampmMatch[3].toUpperCase();
    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    return `${String(hours).padStart(2, "0")}:${minutes}:00`;
  }

  const hmMatch = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (hmMatch) {
    return `${String(Number(hmMatch[1])).padStart(2, "0")}:${hmMatch[2]}:00`;
  }

  const hmsMatch = trimmed.match(/^(\d{1,2}):(\d{2}):(\d{2})$/);
  if (hmsMatch) {
    return `${String(Number(hmsMatch[1])).padStart(2, "0")}:${hmsMatch[2]}:${hmsMatch[3]}`;
  }

  return trimmed;
}

export function formatDateTimeLabel(date: string | null | undefined, time: string | null | undefined): string {
  const displayDate = formatDisplayDate(date);
  const displayTime = formatDisplayTime(time);
  if (displayDate && displayTime) return `${displayDate} at ${displayTime}`;
  if (displayDate) return displayDate;
  if (displayTime) return displayTime;
  return "Not specified";
}
