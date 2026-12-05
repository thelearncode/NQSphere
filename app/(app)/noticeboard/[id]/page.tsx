import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { PageLoading } from "@/components/app-shell/page-parts";
import { PostScreen } from "@/components/noticeboard/post-screen";
import { loadPosts, mayDecide, readReaders, readWriter } from "@/lib/noticeboard/read";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// One update (docs/base-updates.md): from a link of To do, Approvals, Sent or the title of a card.
async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAuth(AUTH.COMMUNICATION_NOTICEBOARD);
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const [post] = await loadPosts(me, [id], today);
  if (!post) notFound();
  const [readers, writer, canDecide] = await Promise.all([
    post.canManage && post.status === "published" ? readReaders(id) : Promise.resolve(null),
    readWriter(me),
    post.status === "waiting" && post.approvalRequestId && post.authorId !== me.id
      ? mayDecide(me, post.approvalRequestId)
      : Promise.resolve(false),
  ]);
  return (
    <PostScreen
      post={post}
      readers={readers}
      dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone, today }}
      serviceName={me.service?.name ?? ""}
      myName={me.profile?.fullName ?? ""}
      writer={writer}
      canDecide={canDecide}
      backHref={canDecide ? "/approvals" : post.canManage && writer ? "/noticeboard/sent" : "/noticeboard"}
    />
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PostPage params={params} />
    </Suspense>
  );
}
