import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth/current-user";
import { MODE_LABEL, MODE_NOTE_COOKIE, isModeRole, modeHref } from "@/lib/auth/modes";
import { ModeNote } from "@/components/app-shell/mode-switch";

/**
 * Admin mode of a person who is also Coordinator: the thin band across the top, and the marker that turns the accent
 * violet (.mode-admin, app/globals.css). Nothing in Coordinator mode or for a person with one role.
 */
export async function ModeBand() {
  const user = await getCurrentUser();
  if (user?.modes?.active !== "SERVICE_ADMIN") return null;
  return <div aria-hidden="true" className="mode-admin pointer-events-none fixed inset-x-0 top-0 z-[60] h-1 bg-nq-acc" />;
}

/** "Switched to Admin mode to open this" after the app changed the mode by itself, with the way back (the cookie lives 30 s). */
export async function ModeNoteGate() {
  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);
  const note = cookieStore.get(MODE_NOTE_COOKIE)?.value;
  if (!user?.modes || !isModeRole(note) || note !== user.modes.active) return null;
  const back = user.modes.other;
  return <ModeNote to={note} backHref={modeHref(back)} backLabel={`Back to ${MODE_LABEL[back]}`} />;
}
