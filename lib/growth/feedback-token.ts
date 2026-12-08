import "server-only";
import { createHash, randomBytes } from "node:crypto";

// The link of a parent (docs/base-growth-plan.md, point 5): a long random code that only the parent who got the email knows.
// The database keeps its hash, never the code.

export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
/** A code that could be one of ours (before asking the database). */
export const looksLikeToken = (token: string) => /^[A-Za-z0-9_-]{40,50}$/.test(token);
