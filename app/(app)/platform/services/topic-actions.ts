"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { chosenPolicies } from "@/lib/courses/of-service";
import { isCourseId } from "@/lib/courses/scope";
import { topicKey } from "@/lib/courses/topics";
import { createClient } from "@/lib/supabase/server";

/** Which policy of a service shows for a topic of the NQSphere courses. "" = found by its title. */
export async function setPolicyTopic(serviceId: string, topic: string, policyId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!hasAuth(me, AUTH.PLATFORM_SERVICES_MANAGE) || !isCourseId(String(serviceId))) return fail("You can't do this.");
  const key = topicKey(String(topic)).slice(0, 120);
  if (!key || (policyId && !isCourseId(String(policyId)))) return fail("You can't do this.");
  const next = { ...(await chosenPolicies(serviceId)) };
  if (policyId) next[key] = policyId;
  else delete next[key];
  const supabase = await createClient();
  const { data, error } = await supabase.from("services").update({ policy_topics: next }).eq("id", serviceId).select("id");
  if (error) return fail(`Could not save: ${error.message}`);
  if (!data.length) return fail("Service not found.");
  refresh();
  return ok("Saved.");
}
