import "server-only";
import { getCurrentUser } from "@/lib/auth/current-user";
import { readLogo } from "@/lib/services/logo";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/team/types";
import { cleanFormat, type CertificateFormat } from "./certificate-format";
import { courseRules } from "./source";
import { ENROLMENT_COLUMNS, toEnrolment, validUntil, type EnrolmentRow } from "./standing";

export type CertificateData = {
  id: string;
  person: string;
  service: string;
  logo: string | null;
  format: CertificateFormat;
  title: string;
  completedOn: string;
  validUntil: string | null;
};

/** A certificate: a time a course was completed. The database gives it to its owner and to who follows them. */
export async function readCertificate(id: string): Promise<CertificateData | null> {
  const me = await getCurrentUser();
  if (!me?.service || !UUID.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("course_enrolments").select(ENROLMENT_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return null;
  const e = toEnrolment(data as EnrolmentRow);
  if (!e.completedOn) return null;
  const [{ data: person }, rules, { logo }] = await Promise.all([
    supabase.from("app_users").select("full_name").eq("id", e.userId).maybeSingle(),
    courseRules([e.courseId]),
    readLogo(me.service.id),
  ]);
  // Asked apart: until their SQL is run these columns do not exist, and the certificate must still open.
  const [kept, current] = await Promise.all([
    supabase.from("course_enrolments").select("certificate").eq("id", id).maybeSingle(),
    supabase.from("services").select("certificate").eq("id", me.service.id).maybeSingle(),
  ]);
  return {
    id: e.id,
    person: (person?.full_name as string | undefined) ?? "",
    service: me.service.name,
    logo: logo?.url ?? null,
    format: cleanFormat(kept.data?.certificate ?? current.data?.certificate),
    title: e.title,
    completedOn: e.completedOn,
    validUntil: validUntil(e.completedOn, rules.get(e.courseId)?.renewalMonths ?? null),
  };
}
