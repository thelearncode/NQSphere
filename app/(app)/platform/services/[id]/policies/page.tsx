import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { cn } from "@/lib/utils";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { SkeletonEditor } from "@/components/policies/skeleton-editor";
import { WordLoad } from "@/components/policies/word-load";
import { LoadedList } from "@/components/policies/loaded-list";
import { readPolicies, readSections } from "@/lib/policies/read";
import { standingOf } from "@/lib/policies/types";

// Platform -> Services -> a service -> Policies (Irene, 08/12/2026: "antes de que ellos entren crearemos su esqueleto,
// subiremos las policies y ya estará en su lado"). The Word comes first and the skeleton comes out of it (Irene,
// 08/12/2026); the "Skeleton" tab is to change it afterwards (docs/base-policies.md).
const STEPS = [
  { key: "upload", label: "Upload the Word" },
  { key: "loaded", label: "What the service has" },
  { key: "skeleton", label: "Skeleton" },
] as const;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ step?: string }> };

async function ServicePolicies({ params, searchParams }: Props) {
  const [{ id }, { step: asked }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireAuth(AUTH.PLATFORM_POLICIES_MANAGE);
  const supabase = await createClient();
  const service = await supabase.from("services").select("id, name, time_zone").eq("id", id).maybeSingle();
  if (service.error) throw new Error(`Could not read the service: ${service.error.message}`);
  if (!service.data) notFound();
  const step = STEPS.find((s) => s.key === asked)?.key ?? "upload";
  const today = todayIn(service.data.time_zone);
  const [sections, openings, policies] = await Promise.all([readSections(id), readPolicies(id, "opening"), readPolicies(id, "policy")]);
  const alive = openings.filter((o) => !o.archived);

  return (
    <>
      <BackLink href={`/platform/services/${id}`} label={service.data.name} />
      <PageTitle title={`Policies of ${service.data.name}`} subtitle="Prepare them before the service comes in." />
      <div className="mb-5 flex flex-wrap gap-0.5 border-b border-nq-line2">
        {STEPS.map((s) => (
          <Link
            key={s.key}
            href={`/platform/services/${id}/policies?step=${s.key}`}
            className={cn(
              "-mb-px border-b-2 px-3.5 py-2 text-sm",
              s.key === step ? "border-nq-ink font-medium" : "border-transparent text-nq-ink2",
            )}
          >
            {s.label}
          </Link>
        ))}
      </div>
      {step === "skeleton" && (
        <SkeletonEditor serviceId={id} sections={sections} openings={alive.map((o) => ({ id: o.id, title: o.title }))} />
      )}
      {step === "upload" && (
        <WordLoad
          serviceId={id}
          sections={sections}
          openings={alive.map((o) => o.title)}
          existing={policies.filter((p) => !p.archived).map((p) => (p.number || p.title).toLowerCase())}
          today={today}
        />
      )}
      {step === "loaded" && (
        <LoadedList
          serviceId={id}
          items={[...openings, ...policies].map((p) => ({
            id: p.id,
            kind: p.kind,
            number: p.number,
            title: p.title,
            version: standingOf(p.versions, today).latest?.version ?? null,
            archived: p.archived,
          }))}
        />
      )}
    </>
  );
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ServicePolicies params={params} searchParams={searchParams} />
    </Suspense>
  );
}
