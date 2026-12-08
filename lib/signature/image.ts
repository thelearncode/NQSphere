// A drawn signature (Irene, 06/12/2026, docs/base-growth-plan.md point 4: "firma dibujada"): a PNG of dark strokes on a
// white background, always WIDTH x HEIGHT pixels, sent as a data URL and kept in public.signatures. The same piece is for
// every module that signs (Growth Plan first; Medical Condition and Medication later). Copied clean from riskcare's
// signature box (read only): no library, pointer events cover touch, pen and mouse.

export const SIGNATURE_WIDTH = 800;
export const SIGNATURE_HEIGHT = 240;
/** The database refuses anything bigger (public.signatures). */
export const SIGNATURE_MAX_CHARS = 150_000;

const PREFIX = "data:image/png;base64,";

/**
 * Is this a signature picture we accept? A PNG data URL of the right size and dimensions. It can't tell a blank box
 * from a drawing: the box only gives a picture once something was drawn.
 */
export function checkSignatureImage(value: unknown): { ok: true; image: string } | { ok: false; error: string } {
  if (typeof value !== "string" || !value.startsWith(PREFIX)) return { ok: false, error: "Draw your signature first." };
  if (value.length > SIGNATURE_MAX_CHARS) return { ok: false, error: "The signature is too big. Clear it and draw it again." };
  const base64 = value.slice(PREFIX.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return { ok: false, error: "The signature is not valid." };
  // PNG header (8 bytes), the IHDR chunk, then width and height (4 bytes each): bytes 16 to 23.
  const head = Buffer.from(base64.slice(0, 44), "base64");
  const isPng = head.length >= 24 && head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (!isPng || head.readUInt32BE(16) !== SIGNATURE_WIDTH || head.readUInt32BE(20) !== SIGNATURE_HEIGHT) {
    return { ok: false, error: "The signature is not valid." };
  }
  return { ok: true, image: value };
}
