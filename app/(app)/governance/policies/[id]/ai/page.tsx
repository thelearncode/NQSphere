import { Suspense } from "react";
import { notFound } from "next/navigation";
import { aiProblem } from "@/lib/ai/ask";
import { AI_DEPTHS, type AiDepth } from "@/lib/ai/depth";
import { usdToAud } from "@/lib/ai-credit/fx";
import { maxPriceCents } from "@/lib/ai-credit/price";
import { readAiCredit } from "@/lib/ai-credit/read";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { PolicyAiReview } from "@/components/policies/policy-ai-review";
import { AI_RUNNING_TEXT, isAiRunning, readLatestReview, readReviewMaterial } from "@/lib/policies/ai-read";
import { readPolicy } from "@/lib/policies/read";
import { labelOf, standingOf } from "@/lib/policies/types";

// The AI review of one policy. The review itself runs in a server action of this page and takes minutes.
export const maxDuration = 300;

type Props = { params: Promise<{ id: string }> };

async function Review({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireAuth(AUTH.GOVERNANCE_POLICIES_MANAGE);
  const policy = await readPolicy(id);
  if (!me.service || !policy || policy.serviceId !== me.service.id || policy.archived) notFound();

  const today = todayIn(timeZoneOf(me));
  const { latest } = standingOf(policy.versions, today);
  const [material, last, credit, rate, running] = await Promise.all([
    readReviewMaterial(policy, today, { ask: "", withNotes: true }),
    readLatestReview(id, latest?.publishedAt ?? null),
    readAiCredit(me.id, me),
    usdToAud(),
    isAiRunning(me.id),
  ]);
  const name = material.from ? labelOf(material.from) : policy.title;
  const problem =
    aiProblem() ??
    (last.ready ? null : "The AI review is not set up in the database yet.") ??
    (rate === null ? "The AI service is not available right now." : null) ??
    (running ? AI_RUNNING_TEXT : null);

  return (
    <>
      <BackLink href={`/governance/policies/${id}`} label={name} />
      <PageTitle
        title="AI review"
        subtitle={`${name} · changes go to a draft${latest ? `: the team keeps seeing version ${latest.version} until you publish` : ""}`}
      />
      <PolicyAiReview
        serviceId={me.service.id}
        policyId={id}
        kind={policy.kind}
        number={material.from?.number ?? ""}
        title={material.from?.title ?? policy.title}
        sections={material.boxes}
        saved={last.review}
        options={(Object.keys(AI_DEPTHS) as AiDepth[]).map((key) => {
          const d = AI_DEPTHS[key];
          return {
            key,
            label: d.label,
            about: d.about,
            // A little over, for what the person may add in the window.
            maxCents: rate === null ? null : maxPriceCents(d.model, material.chars + 2000, d.maxTokens, rate, d.web),
          };
        })}
        balanceCents={credit?.balanceCents ?? null}
        noteCount={material.noteCount}
        problem={problem}
      />
    </>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Review params={params} />
    </Suspense>
  );
}
