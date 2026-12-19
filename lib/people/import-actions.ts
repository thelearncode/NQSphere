"use server";

import { refresh } from "next/cache";
import { getAddressProvider } from "@/lib/address-lookup";
import { addLinks } from "@/lib/team/actions";
import { checkAnswers } from "@/lib/forms/answers";
import { effectiveForm } from "@/lib/forms/read";
import type { AddressAnswer, FormContent } from "@/lib/forms/types";
import { readTypes } from "@/lib/documents/read";
import { createClient } from "@/lib/supabase/server";
import { peopleManager, type PeopleManager } from "@/lib/people/access";
import { createPerson } from "@/lib/people/create";
import { importColumns, type ImportColumn } from "@/lib/people/import-columns";
import { ADDRESS_LINE2, directoryOf, previewOf, readSheet, relaxed } from "@/lib/people/import-read";
import {
  IMPORT_BATCH,
  IMPORT_MAX_BYTES,
  type BatchResult,
  type GuideColumn,
  type ImportRow,
  type Preview,
} from "@/lib/people/import-types";
import { isTeamRole } from "@/lib/people/types";

// The bulk upload of the team from an Excel (Irene, 18/12/2026, docs/base-the-team.md). For now only the Service Admin
// does it, for their own service (decided 18/12/2026: "por ahora que sea el admin del servicio el que lo haga"). Every
// person enters as "not invited": nothing is sent. One file = one role.

type Context = { manager: PeopleManager; serviceId: string; content: FormContent; columns: ImportColumn[] };

async function contextFor(roleCode: string): Promise<Context | { error: string }> {
  const manager = await peopleManager();
  if (!manager || manager.scope !== "team" || !manager.serviceId) return { error: "You can't do this." };
  const supabase = await createClient();
  const { data: role } = await supabase.from("roles").select("code, scope").eq("code", roleCode).eq("scope", "service").maybeSingle();
  if (!role || !isTeamRole(role)) return { error: "Choose the role of the people in the file." };
  const form = await effectiveForm("team_member", manager.serviceId);
  return { manager, serviceId: manager.serviceId, content: form.content, columns: importColumns(roleCode, form.content) };
}

/** The columns of the Excel for a role, for the information window. */
export async function importGuide(roleCode: string): Promise<{ error: string } | { columns: GuideColumn[] }> {
  const ctx = await contextFor(roleCode);
  if ("error" in ctx) return ctx;
  return {
    columns: ctx.columns.map((c) => ({ header: c.header, required: c.required, how: c.how, example: c.example })),
  };
}

/** Reads the file and says, row by row, what would be imported. Saves nothing. */
export async function previewImport(formData: FormData): Promise<{ error: string } | { preview: Preview }> {
  const roleCode = String(formData.get("roleCode") ?? "");
  const file = formData.get("file");
  const ctx = await contextFor(roleCode);
  if ("error" in ctx) return ctx;
  if (!(file instanceof File) || file.size === 0) return { error: "Choose the Excel file." };
  if (file.size > IMPORT_MAX_BYTES) return { error: "The file is too big. Split it in two." };

  const sheet = await readSheet(await file.arrayBuffer(), ctx.columns);
  if ("error" in sheet) return sheet;
  const dir = await directoryOf(ctx.serviceId);
  const types = await readTypes(ctx.serviceId);
  return { preview: previewOf(sheet, ctx.columns, roleCode, ctx.content, ctx.serviceId, dir, types) };
}

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, "");

/**
 * The address of a home: found in Geoscape when the line is the same as one of its addresses (then it is verified),
 * otherwise kept as written, like an address typed by hand.
 */
async function addressOf(
  line1: string,
  line2: string,
): Promise<{ answer: AddressAnswer; verified: boolean; reason?: "off" | "busy" | "not_found" } | null> {
  const m = ADDRESS_LINE2.exec(line2);
  if (!m) return null;
  const manual: AddressAnswer = { line1, suburb: m[1].trim(), state: m[2].toUpperCase(), postcode: m[3], source: "", sourceId: "" };
  const provider = getAddressProvider();
  if (!provider) return { answer: manual, verified: false, reason: "off" };
  let busy = false;
  try {
    const query = `${line1}, ${manual.suburb} ${manual.state} ${manual.postcode}`;
    const hit = (await provider.suggest(query)).find((s) => norm(s.label) === norm(query));
    const resolved = hit ? await provider.resolve(hit.id) : null;
    if (resolved) {
      const { line1: l1, suburb, state, postcode, sourceId } = resolved;
      return { answer: { line1: l1, suburb, state, postcode, source: provider.id, sourceId }, verified: true };
    }
  } catch (e) {
    busy = true;
    console.error("Address search failed during the import:", e);
  }
  return { answer: manual, verified: false, reason: busy ? "busy" : "not_found" };
}

/** One batch of the file. The screen sends the rows without errors, a few at a time, and this checks them again. */
export async function importBatch(
  roleCode: string,
  rows: ImportRow[],
  wwcTypeId: string | null,
): Promise<{ error: string } | { results: BatchResult[] }> {
  const ctx = await contextFor(roleCode);
  if ("error" in ctx) return ctx;
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > IMPORT_BATCH) return { error: "Too many people at once." };
  const { manager, serviceId, content } = ctx;
  const supabase = await createClient();
  // The document that is the WWC: one of this service's, still asked for.
  const wwcType = wwcTypeId ? ((await readTypes(serviceId)).find((t) => t.id === wwcTypeId) ?? null) : null;
  if (wwcTypeId && !wwcType) return { error: "The document chosen for the WWC is not available." };
  const dir = await directoryOf(serviceId);
  const results: BatchResult[] = [];

  for (const row of rows) {
    const fullName = `${String(row.firstName ?? "").trim()} ${String(row.surname ?? "").trim()}`.replace(/\s+/g, " ").trim();
    const email = String(row.email ?? "").trim().toLowerCase();
    const result: BatchResult = { line: Number(row.line) || 0, name: fullName, email, ok: false, messages: [] };
    results.push(result);

    const checked = checkAnswers(relaxed(content), row.answers ?? {}, { roles: [roleCode] }, serviceId);
    if (!checked.ok) {
      result.messages.push(checked.error);
      continue;
    }
    const created = await createPerson(manager, {
      fullName,
      email,
      serviceId,
      roleCode,
      phone: typeof row.phone === "string" ? row.phone.trim().slice(0, 30) : null,
    });
    if ("error" in created) {
      result.messages.push(created.error);
      continue;
    }
    result.ok = true;
    const id = created.id;
    const now = new Date().toISOString();

    if (Object.keys(checked.answers).length) {
      const saved = await supabase
        .from("team_profiles")
        .upsert({ user_id: id, service_id: serviceId, answers: checked.answers, updated_at: now, updated_by: manager.me.id });
      if (saved.error) result.messages.push(`Added, but the professional details were not saved: ${saved.error.message}`);
    }

    if (row.address && roleCode === "EDUCATOR" && checked.answers.relief_only !== "yes") {
      // A short pause between addresses: Geoscape answers 429 when it is asked too fast.
      await new Promise((resolve) => setTimeout(resolve, 300));
      const address = await addressOf(String(row.address.line1 ?? "").trim(), String(row.address.line2 ?? "").trim());
      if (!address) result.messages.push("Added, but the address was not valid: add it in My Home.");
      else {
        const saved = await supabase
          .from("homes")
          .upsert({ educator_id: id, service_id: serviceId, answers: { address: address.answer }, updated_at: now, updated_by: manager.me.id });
        if (saved.error) result.messages.push(`Added, but My Home was not saved: ${saved.error.message}`);
        else if (!address.verified) {
          // Each reason says what happened, so it is not read as a wrong address when it was not.
          result.messages.push(
            address.reason === "off"
              ? "The address search is off: kept as written."
              : address.reason === "busy"
                ? "Geoscape did not answer in time (too many requests): kept as written. Check it in My Home."
                : "The address was not found in Geoscape: kept as written.",
          );
        }
      }
    }

    if (row.wwc && wwcType && (row.wwc.number || row.wwc.expiresOn)) {
      const saved = await supabase.from("team_document_pending").insert({
        person_id: id,
        type_id: wwcType.id,
        service_id: serviceId,
        number: String(row.wwc.number ?? "").trim().slice(0, 60) || null,
        expires_on: typeof row.wwc.expiresOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.wwc.expiresOn) ? row.wwc.expiresOn : null,
      });
      if (saved.error) result.messages.push(`Added, but the WWC was not saved: ${saved.error.message}`);
    }

    const idsOf = (emails: string[], role: string) =>
      [...new Set(emails)].map((e) => dir.get(e)).filter((p): p is NonNullable<typeof p> => !!p && p.roles.includes(role)).map((p) => p.id);
    const coordinators = idsOf(Array.isArray(row.coordinators) ? row.coordinators : [], "COORDINATOR");
    if (coordinators.length) {
      const linked = await addLinks({ kind: "coordinator", memberIds: coordinators, educatorIds: [id] });
      if (linked.error !== undefined) result.messages.push(`Added, but the coordinators were not linked: ${linked.error}`);
    }
    const educators = idsOf(Array.isArray(row.assistantOf) ? row.assistantOf : [], "EDUCATOR");
    if (roleCode === "ASSISTANT" && educators.length) {
      const linked = await addLinks({ kind: "assistant", memberIds: [id], educatorIds: educators });
      if (linked.error !== undefined) result.messages.push(`Added, but the educators were not linked: ${linked.error}`);
    }
  }

  refresh();
  return { results };
}
