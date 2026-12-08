// The videos of a course are YouTube or Vimeo links (Irene, 06/12/2026). Pure: reading the link, and counting what was
// really watched (jumping to the end does not count).

export type VideoSource = { provider: "youtube" | "vimeo"; embedUrl: string; origin: string };

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** A YouTube or Vimeo link, ready to embed. Anything else: null. */
export function videoSource(raw: string): VideoSource | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "youtu.be") {
    const id =
      host === "youtu.be"
        ? parts[0]
        : parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live"
          ? parts[1]
          : url.searchParams.get("v");
    if (!id || !YOUTUBE_ID.test(id)) return null;
    const origin = "https://www.youtube-nocookie.com";
    return { provider: "youtube", origin, embedUrl: `${origin}/embed/${id}?enablejsapi=1&rel=0&playsinline=1` };
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const rest = parts[0] === "video" ? parts.slice(1) : parts;
    const id = rest[0];
    if (!id || !/^\d{5,12}$/.test(id)) return null;
    // An unlisted video carries a second code, in the path or as ?h=.
    const hash = rest[1] ?? url.searchParams.get("h");
    const h = hash && /^[A-Za-z0-9]{6,20}$/.test(hash) ? `?h=${hash}` : "";
    const origin = "https://player.vimeo.com";
    return { provider: "vimeo", origin, embedUrl: `${origin}/video/${id}${h}` };
  }
  return null;
}

/** The share of the video that has to be seen to count it as watched. */
export const WATCHED_SHARE = 0.9;
// The players tell the time several times a second; a bigger step than this is a jump, not watching.
const MAX_STEP = 3;

/** Adds the seconds played between two reports of the player. */
export function addWatched(seen: Set<number>, from: number | null, to: number): void {
  if (from === null || to < from || to - from > MAX_STEP) return;
  for (let s = Math.floor(from); s <= Math.floor(to); s++) seen.add(s);
}

/** How far to "watched", from 0 to 1. */
export function watchedProgress(seen: ReadonlySet<number>, duration: number): number {
  const needed = Math.floor(duration * WATCHED_SHARE);
  return needed > 0 ? Math.min(1, seen.size / needed) : 0;
}
