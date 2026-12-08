"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { checkQuestions } from "@/lib/growth/family-questions";
import { UUID } from "@/lib/growth/types";

// The templates of questions of a coordinator (docs/base-growth-plan.md, point 5; Irene, 07/12/2026): a bank of her own, for
// children of different ages, families of different kinds, school holidays... Only she sees and changes hers (RLS).

const NAME_MAX = 60;

/** Saves the questions as a template with this name; one with the same name is replaced. */
export async function saveFamilyTemplate(name: string, form: unknown): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  const n = String(name ?? "").trim();
  if (!n) return fail("Give the template a name.");
  if (n.length > NAME_MAX) return fail(`The name can have at most ${NAME_MAX} characters.`);
  const checked = checkQuestions(form);
  if (!checked.ok) return fail(checked.error);
  const supabase = await createClient();
  const { error } = await supabase.from("growth_family_templates").upsert(
    {
      user_id: me.id,
      service_id: me.service.id,
      name: n,
      content: checked.content,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,name" },
  );
  if (error) return fail(`Could not save the template: ${error.message}`);
  refresh();
  return ok(`Saved as your template "${n}".`);
}

export async function deleteFamilyTemplate(id: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  if (!UUID.test(id)) return fail("Template not found.");
  const supabase = await createClient();
  const { error } = await supabase.from("growth_family_templates").delete().eq("id", id).eq("user_id", me.id);
  if (error) return fail(`Could not delete the template: ${error.message}`);
  refresh();
  return ok("Template deleted.");
}
