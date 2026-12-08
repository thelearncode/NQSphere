"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { isAuTimeZone, todayIn } from "@/lib/time-zones";
import { isAbn } from "@/lib/billing/types";

// Platform -> Services: the services (Koolanga...), their data and the modules each one has contracted.
// Written with the session of who changes it (RLS: PLATFORM.SERVICES.MANAGE).

const CODE_PATTERN = /^[a-z][a-z0-9_]*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"];

/** A new service, with the modules every service has (is_mandatory) from today. Answers the id of the service. */
export async function createService(input: { name: string; code: string; timeZone: string }): Promise<ActionResult> {
  const me = await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  const name = input.name.trim();
  const code = input.code.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!name) return fail("Enter the name.");
  if (!CODE_PATTERN.test(code)) return fail("The code uses small letters, numbers and _ (for example koolanga).");
  if (!isAuTimeZone(input.timeZone)) return fail("Choose the time zone.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .insert({ name, code, time_zone: input.timeZone, created_by: me.id })
    .select("id")
    .single();
  if (error) return fail(error.code === "23505" ? "There is already a service with this code." : error.message);

  const { data: mandatory } = await supabase.from("modules").select("code").eq("is_mandatory", true);
  if (mandatory && mandatory.length > 0) {
    const today = todayIn(input.timeZone);
    await supabase
      .from("service_modules")
      .insert(mandatory.map((m) => ({ service_id: data.id, module_code: m.code, starts_on: today, created_by: me.id })));
  }
  refresh();
  return ok(data.id);
}

export type ServiceInput = {
  name: string;
  /** For the invoices (Irene, 08/12/2026). undefined: their SQL has not been run yet. */
  legalName?: string;
  abn?: string;
  line1: string;
  suburb: string;
  state: string;
  postcode: string;
  addressSource: string;
  addressSourceId: string;
  phone: string;
  email: string;
  timeZone: string;
  status: string;
};

export async function saveService(id: string, input: ServiceInput): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  const t = (s: string) => s.trim();
  const name = t(input.name);
  const email = t(input.email).toLowerCase();
  if (!name) return fail("Enter the name.");
  const abn = t(input.abn ?? "");
  if (abn && !isAbn(abn)) return fail("An ABN has 11 digits.");
  if (input.state && !STATES.includes(input.state)) return fail("Choose the state.");
  if (t(input.postcode) && !/^[0-9]{4}$/.test(t(input.postcode))) return fail("The postcode has 4 numbers.");
  if (email && !EMAIL_PATTERN.test(email)) return fail("Enter a valid email.");
  if (!isAuTimeZone(input.timeZone)) return fail("Choose the time zone.");
  if (input.status !== "active" && input.status !== "archived") return fail("Choose the status.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .update({
      name,
      ...(input.abn === undefined ? {} : { legal_name: t(input.legalName ?? "") || null, abn: abn || null }),
      address_line1: t(input.line1) || null,
      suburb: t(input.suburb) || null,
      state: input.state || null,
      postcode: t(input.postcode) || null,
      address_source: input.addressSource || null,
      address_source_id: input.addressSourceId || null,
      phone: t(input.phone) || null,
      email: email || null,
      time_zone: input.timeZone,
      status: input.status,
    })
    .eq("id", id);
  if (error) return fail(`Could not save the service: ${error.message}`);
  refresh();
  return ok("Saved.");
}

/** Contract a module from a date. */
export async function addModule(serviceId: string, moduleCode: string, startsOn: string): Promise<ActionResult> {
  const me = await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return fail("Choose the start date.");
  const supabase = await createClient();
  const { data: open } = await supabase
    .from("service_modules")
    .select("id, ends_on")
    .eq("service_id", serviceId)
    .eq("module_code", moduleCode);
  if ((open ?? []).some((r) => r.ends_on === null || r.ends_on > startsOn)) {
    return fail("This module is already contracted on that date.");
  }
  const { error } = await supabase
    .from("service_modules")
    .insert({ service_id: serviceId, module_code: moduleCode, starts_on: startsOn, created_by: me.id });
  if (error) return fail(`Could not add the module: ${error.message}`);
  refresh();
  return ok("Module added.");
}

/**
 * Stop a module from today (it stops counting today). A contract that has not started yet, or starts today, is deleted:
 * it never counted.
 */
export async function endModule(rowId: number): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("service_modules")
    .select("id, starts_on, module_code, services(time_zone), modules(is_mandatory)")
    .eq("id", rowId)
    .maybeSingle();
  if (error || !row) return fail("Contract not found.");
  const r = row as unknown as {
    starts_on: string;
    services: { time_zone: string } | null;
    modules: { is_mandatory: boolean } | null;
  };
  if (r.modules?.is_mandatory) return fail("This module is part of every service: it can't be stopped.");

  const today = todayIn(r.services?.time_zone ?? "Australia/Perth");
  const result =
    r.starts_on >= today
      ? await supabase.from("service_modules").delete().eq("id", rowId)
      : await supabase.from("service_modules").update({ ends_on: today }).eq("id", rowId);
  if (result.error) return fail(`Could not stop the module: ${result.error.message}`);
  refresh();
  return ok("Module stopped.");
}
