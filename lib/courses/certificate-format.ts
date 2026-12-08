// How the course certificate of a service looks (Irene, 08/12/2026; docs/base-marca.md): one common sheet with a few
// choices. Who signs is written here by hand, never taken from a role: it may be anybody, also somebody without a user.
// Pure: used by the editor of Platform > Services, the server and the certificate.

export const CERTIFICATE_COLOURS = ["#1F1F1D", "#185FA5", "#2F6B4F", "#8A3B5C", "#B4622A"];

export const SIGNER_MAX = 80;
export const FOOT_MAX = 300;
/** The picture of the signature goes inside the data (small, and only the service reads it). */
export const SIGNATURE_MAX_CHARS = 250_000;

export type CertificateFormat = {
  colour: string;
  signerName: string;
  signerRole: string;
  /** A small PNG as a data address, or null: a line to sign by hand. */
  signature: string | null;
  foot: string;
};

export const NO_FORMAT: CertificateFormat = {
  colour: CERTIFICATE_COLOURS[0],
  signerName: "",
  signerRole: "",
  signature: null,
  foot: "",
};

export function cleanFormat(raw: unknown): CertificateFormat {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  const signature = typeof v.signature === "string" ? v.signature : "";
  return {
    colour: CERTIFICATE_COLOURS.includes(v.colour as string) ? (v.colour as string) : NO_FORMAT.colour,
    signerName: text(v.signerName, SIGNER_MAX),
    signerRole: text(v.signerRole, SIGNER_MAX),
    signature:
      signature.startsWith("data:image/png;base64,") && signature.length <= SIGNATURE_MAX_CHARS ? signature : null,
    foot: text(v.foot, FOOT_MAX),
  };
}
