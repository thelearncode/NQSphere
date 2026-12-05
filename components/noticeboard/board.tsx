"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/app-shell/form-parts";
import { SegmentedLinks } from "@/components/app-shell/segmented-links";
import { PostCard, type CardDates } from "@/components/noticeboard/post-card";
import { Composer } from "@/components/noticeboard/composer";
import { audienceOf, markSeen, morePosts } from "@/lib/noticeboard/actions";
import type { FeedPage } from "@/lib/noticeboard/read";
import { FEED_FILTERS, type AudiencePick, type FeedFilter, type PostView, type Writer } from "@/lib/noticeboard/types";

// The Board (docs/base-updates.md): one screen for everybody, the whole width (Irene, 05/12/2026). The wall of updates,
// pinned first, 20 at a time with "Show more"; the quick filters and the search; the column "Waiting for you" on the
// right (`aside`, read on the server). An update counts as seen when it shows on the screen (Opción, 05/12/2026).

/** The window of writing, for a new update or to change one. */
export type Writing = { post: PostView | null; audience: AudiencePick[] } | null;

/** Watches the cards on screen and marks the new ones as seen, a few at a time. */
function useSeen(posts: PostView[]) {
  const sent = useRef(new Set<string>());
  useEffect(() => {
    const queue = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      timer = null;
      const ids = [...queue];
      queue.clear();
      if (ids.length) void markSeen(ids);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.postId;
          if (!e.isIntersecting || !id || sent.current.has(id)) continue;
          sent.current.add(id);
          queue.add(id);
          observer.unobserve(e.target);
        }
        if (queue.size && !timer) timer = setTimeout(flush, 1200);
      },
      { threshold: 0.4 },
    );
    for (const p of posts) {
      if (p.seenAt || p.canManage || p.status !== "published" || sent.current.has(p.id)) continue;
      const el = document.querySelector(`[data-post-id="${p.id}"]`);
      if (el) observer.observe(el);
    }
    return () => {
      observer.disconnect();
      if (timer) {
        clearTimeout(timer);
        flush();
      }
    };
  }, [posts]);
}

export function Board({
  page,
  filter,
  q,
  dates,
  serviceName,
  myName,
  writer,
  aside,
}: {
  page: FeedPage;
  filter: FeedFilter;
  q: string;
  dates: CardDates;
  serviceName: string;
  myName: string;
  writer: Writer | null;
  aside: React.ReactNode;
}) {
  const router = useRouter();
  const [base, setBase] = useState(page);
  const [posts, setPosts] = useState(page.posts);
  const [next, setNext] = useState(page.next);
  if (base !== page) {
    // The server read the Board again (after saving, or another filter): start from it.
    setBase(page);
    setPosts(page.posts);
    setNext(page.next);
  }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [writing, setWriting] = useState<Writing>(null);
  const [search, setSearch] = useState(q);
  useSeen(posts);

  const replace = (p: PostView) => setPosts((list) => list.map((x) => (x.id === p.id ? p : x)));
  const href = (f: FeedFilter, text: string) => {
    const params = new URLSearchParams();
    if (f !== "all") params.set("f", f);
    if (text.trim()) params.set("q", text.trim());
    const s = params.toString();
    return `/noticeboard${s ? `?${s}` : ""}`;
  };

  async function more() {
    if (!next) return;
    setLoading(true);
    setError(null);
    const r = await morePosts(filter, q, next);
    setLoading(false);
    if ("error" in r) return setError(r.error);
    setPosts((list) => [...list, ...r.posts.filter((p) => !list.some((x) => x.id === p.id))]);
    setNext(r.next);
  }

  async function edit(post: PostView) {
    const audience = await audienceOf(post.id);
    setWriting({ post, audience });
  }

  const filters = FEED_FILTERS.filter((f) => f.key !== "mine" || writer);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3 pr-28">
        <h1 className="text-2xl font-medium">Noticeboard</h1>
        {writer && (
          <SegmentedLinks
            options={[
              { href: "/noticeboard", label: "Board" },
              { href: "/noticeboard/sent", label: "Sent" },
            ]}
          />
        )}
        {writer && (
          <Button className="ml-auto" onClick={() => setWriting({ post: null, audience: [] })}>
            <Plus strokeWidth={2} /> New update
          </Button>
        )}
      </div>
      <Notice message={notice} onClose={() => setNotice(null)} />

      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(340px,30%)]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((f) => (
              <Link
                key={f.key}
                href={href(f.key, q)}
                className={cn(
                  "rounded-lg border px-3 py-1 text-[13px]",
                  filter === f.key ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line2 bg-white hover:bg-nq-page",
                )}
              >
                {f.label}
              </Link>
            ))}
            <form
              className="relative ml-auto w-full sm:w-64"
              onSubmit={(e) => {
                e.preventDefault();
                router.push(href(filter, search));
              }}
            >
              <Search className="absolute left-2.5 top-2.5 size-4 text-nq-ink3" strokeWidth={1.75} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search updates" aria-label="Search updates" className="bg-white pl-8" />
            </form>
          </div>

          {posts.length === 0 && (
            <div className="rounded-[14px] border border-nq-line bg-white px-5 py-10 text-center text-[13px] text-nq-ink3">
              {q || filter !== "all" ? "No updates found." : "No updates yet."}
            </div>
          )}
          {posts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              dates={dates}
              serviceName={serviceName}
              myName={myName}
              onChange={replace}
              onEdit={writer ? edit : undefined}
              onDeleted={() => {
                setPosts((list) => list.filter((x) => x.id !== p.id));
                setNotice("Update deleted.");
              }}
            />
          ))}
          {error && <p className="text-[13px] text-nq-bad">{error}</p>}
          {next && (
            <div className="text-center">
              <Button variant="outline" onClick={() => void more()} disabled={loading}>
                {loading ? "Loading..." : "Show more"}
              </Button>
            </div>
          )}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-7">{aside}</aside>
      </div>

      {writer && (
        <Composer
          open={writing !== null}
          onClose={() => setWriting(null)}
          onDone={(m) => {
            setWriting(null);
            setNotice(m);
          }}
          writer={writer}
          today={dates.today}
          post={writing?.post ?? null}
          audience={writing?.audience ?? []}
        />
      )}
    </>
  );
}
