import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { readContent } from "@/lib/forms/content";
import { formKind, type FormKind } from "@/lib/forms/kinds";
import { FILES_BUCKET, isFileType, type Answers, type FileAnswer, type FormContent } from "@/lib/forms/types";

// Reading designs (table form_definitions). One row per kind for the base (service_id null, Irene's) and at most one
// per kind and service (the service's copy). `content` = what is published (null: never published); `draft` = changes
// not published yet. Which design a service uses: its own published copy, else the published base, else the starting
// design of the code ("Standard"), so a screen works before Irene publishes anything.

export type DefinitionRow = {
  id: string;
  kind: string;
  service_id: string | null;
  content: unknown;
  draft: unknown;
  version: number;
  published_at: string | null;
  updated_at: string;
};

export const DEFINITION_COLUMNS = "id, kind, service_id, content, draft, version, published_at, updated_at";

/** Who may change a design: Irene for the base and the copies not published yet; the service for its own copy once
 *  published (docs/base-formularios.md). The database checks the same (RLS). */
export function mayEditDesign(me: CurrentUser | null, row: { service_id: string | null; content: unknown }): boolean {
  if (!me) return false;
  if (row.service_id === null || row.content === null) return hasAuth(me, AUTH.PLATFORM_FORMS_MANAGE);
  return hasAuth(me, AUTH.MASTER_DATA_FORMS) && me.service?.id === row.service_id;
}

export type EffectiveForm = {
  kind: FormKind;
  content: FormContent;
  /** own: the service's copy; base: Irene's base; standard: nothing published yet. */
  source: "own" | "base" | "standard";
  version: number;
};

export async function effectiveForm(kindKey: string, serviceId: string): Promise<EffectiveForm> {
  const kind = formKind(kindKey);
  if (!kind) throw new Error(`Unknown form: ${kindKey}`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("form_definitions")
    .select("service_id, content, version")
    .eq("kind", kind.key)
    .or(`service_id.is.null,service_id.eq.${serviceId}`)
    .not("content", "is", null);
  if (error) throw new Error(`Could not read the form: ${error.message}`);
  const own = data.find((r) => r.service_id === serviceId);
  const base = data.find((r) => r.service_id === null);
  const row = own ?? base;
  if (!row) return { kind, content: kind.seed, source: "standard", version: 0 };
  return { kind, content: readContent(kind, row.content), source: own ? "own" : "base", version: row.version };
}

/** The paths of the files (and photos) of some answers, for the questions of a design. */
export function filePaths(content: FormContent, answers: Answers): string[] {
  return content.sections
    .flatMap((s) => s.fields)
    .filter((f) => isFileType(f.type))
    .flatMap((f) => (Array.isArray(answers[f.key]) ? (answers[f.key] as FileAnswer[]).map((a) => a.path) : []))
    .filter((p): p is string => typeof p === "string");
}

/** Links to see the files of some answers (1 hour). Only call it after reading the record with RLS: who can read the
 *  record can see its files. The bucket has no read policy: files are only reached through these links.
 *  Several records at once (a list): one call for all of them. */
export async function fileLinks(content: FormContent, answers: Answers | Answers[]): Promise<Record<string, string>> {
  const paths = (Array.isArray(answers) ? answers : [answers]).flatMap((a) => filePaths(content, a));
  if (paths.length === 0) return {};
  const { data, error } = await createAdminClient().storage.from(FILES_BUCKET).createSignedUrls(paths, 3600);
  if (error || !data) return {};
  const links: Record<string, string> = {};
  for (const item of data) if (item.path && item.signedUrl) links[item.path] = item.signedUrl;
  return links;
}

/** Answers as stored (a JSON object), or empty. */
export function storedAnswers(raw: unknown): Answers {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Answers) : {};
}
