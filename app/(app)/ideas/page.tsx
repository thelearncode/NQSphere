import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { readBoard } from "@/lib/ideas/read";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { FormError } from "@/components/app-shell/form-parts";
import { IdeasScreen } from "@/components/ideas/ideas-screen";

// Communications -> Got a Good Idea? (docs/base-ideas.md, Irene, 05/12/2026: "todo ok, móntalo"). One board for every
// service. The same screen for everybody: the NQSphere team (PLATFORM.IDEAS.MANAGE) also sees who wrote each idea and
// the buttons to manage; the others (COMMUNICATION.IDEAS) write, vote and comment.
async function IdeasPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const me = await getCurrentUser();
  if (!me) redirect("/auth/login");
  const isTeam = hasAuth(me, AUTH.PLATFORM_IDEAS_MANAGE);
  if (!isTeam && !hasAuth(me, AUTH.COMMUNICATION_IDEAS)) notFound();

  const [board, { view }] = await Promise.all([readBoard(isTeam), searchParams]);
  return (
    <>
      <PageTitle
        title="Got a Good Idea?"
        subtitle={
          isTeam
            ? "Ideas from every service. You see who wrote each one; nobody else does."
            : "Ideas and suggestions for NQSphere, shared by everybody who uses it. Vote for the ones you want first."
        }
      />
      {board.ok ? (
        <IdeasScreen
          ideas={board.ideas}
          categories={board.categories}
          isTeam={isTeam}
          dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(me) }}
          initialView={view === "roadmap" ? "roadmap" : "ideas"}
          reportHref={isTeam ? null : "/helpdesk?new=app-problem"}
        />
      ) : (
        <FormError message={board.error} />
      )}
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <IdeasPage searchParams={searchParams} />
    </Suspense>
  );
}
