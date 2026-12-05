import { formatDate, type DateFormat } from "@/lib/date-format";

/** When something was written, as social screens say it: "Just now", "5 min", "3 h", "Yesterday", then the date. */
export function timeAgo(iso: string, d: { dateFormat: DateFormat; timeZone: string }, now: number = Date.now()): string {
  const ms = now - new Date(iso).getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  if (h < 48) return "Yesterday";
  return formatDate(iso, d.dateFormat, d.timeZone);
}

/** Initials for an avatar: "Sarah Jones" -> "SJ" (the same as initialsOf on the server). */
export function initials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
