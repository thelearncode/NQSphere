/** What a server action answers to the screen: a message to show, good or bad. Shared by every screen. */
export type ActionResult = { ok: string; error?: undefined } | { ok?: undefined; error: string };

export const ok = (message: string): ActionResult => ({ ok: message });
export const fail = (message: string): ActionResult => ({ error: message });

/** A text field of a form, trimmed ("" when missing). */
export function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}
