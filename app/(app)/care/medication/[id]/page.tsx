import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { createClient } from "@/lib/supabase/server";
import { fileLinks } from "@/lib/forms/read";
import { medicationDesign, nowIn, peopleOf, readForms, readSignatures } from "@/lib/medication/read";
import { PageLoading } from "@/components/app-shell/page-parts";
import { MedicationView, type FormOpen } from "@/components/medication/form-view";

// One medication form (docs/base-medication.md, NQSphere): the paper, what was received and each dose. ?do=sign, ask,
// receive, dose or home opens that window (the buttons of the list and of To do).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OPEN = ["sign", "ask", "receive", "dose", "home"];

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ do?: string }> };

async function FormPage({ params, searchParams }: Props) {
  const me = await requireAuth(AUTH.CARE_MEDICATION);
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const form = (await readForms(me, { id }))[0];
  if (!form) notFound();
  const serviceId = me.service?.id ?? "";
  const supabase = await createClient();
  const [design, people, signatures, child] = await Promise.all([
    medicationDesign(serviceId),
    peopleOf([form.childId], me.id),
    readSignatures(form.id),
    supabase.from("children").select("date_of_birth").eq("id", form.childId).maybeSingle(),
  ]);
  // Who reads the form reads its files.
  const links = await fileLinks(design, [form.answers, ...form.receipts.map((r) => r.answers)]);
  const timeZone = timeZoneOf(me);
  return (
    <MedicationView
      key={form.id}
      form={form}
      design={design}
      links={links}
      people={people.get(form.childId) ?? []}
      signatures={signatures}
      sheet={{ serviceId, dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone, today: todayIn(timeZone) }}
      now={nowIn(timeZone)}
      serviceName={me.service?.name ?? ""}
      born={(child.data?.date_of_birth as string | null) ?? null}
      open={OPEN.includes(query.do ?? "") ? (query.do as FormOpen) : null}
    />
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <FormPage {...props} />
    </Suspense>
  );
}
