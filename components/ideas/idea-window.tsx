"use client";

import { useCallback, useEffect, useState } from "react";
import { GitMerge, Lock, Pencil, Split, Trash2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { cn } from "@/lib/utils";
import { formatDate, formatDateTime } from "@/lib/date-format";
import {
  commentIdea,
  editIdea,
  loadIdeaDetail,
  setIdeaCategory,
  setIdeaResponse,
  setIdeaStatus,
  setRoadmapVisible,
  voteIdea,
} from "@/lib/ideas/actions";
import {
  COMMENT_MAX,
  DETAILS_MAX,
  eventText,
  IDEA_STATUSES,
  ideaCode,
  isOpen,
  isRoadmapStatus,
  RESPONSE_MAX,
  STATUS_LABEL,
  TEAM_NAME,
  TITLE_MAX,
  type Idea,
  type IdeaCategory,
  type IdeaComment,
  type IdeaDetail,
  type IdeaStatus,
} from "@/lib/ideas/types";
import { CategoryTag, CodeTag, IconButton, StatusPill, VoteBox } from "@/components/ideas/bits";
import type { IdeasDates } from "@/components/ideas/ideas-screen";
import type { ManageKind } from "@/components/ideas/manage-windows";

/** When the server does not answer (no connection, the app being updated): a message instead of an error. */
const UNREACHABLE = { error: "Could not load the idea. Close it and open it again." } as const;

/**
 * One idea (docs/base-ideas.md): on the left the text, the NQSphere response and the comments; on the right its data
 * and, for the NQSphere team, its controls (status, category, Roadmap, who wrote it, votes by role) and the History.
 * Everybody but the team sees authors as Anonymous, themselves as You, and the History only with merges and splits.
 */
export function IdeaWindow({
  idea,
  ideas,
  categories,
  isTeam,
  dates,
  onClose,
  onManage,
  onDone,
}: {
  idea: Idea;
  ideas: Idea[];
  categories: IdeaCategory[];
  isTeam: boolean;
  dates: IdeasDates;
  onClose: () => void;
  onManage: (kind: ManageKind) => void;
  onDone: (message: string) => void;
}) {
  const [detail, setDetail] = useState<IdeaDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [comment, setComment] = useState("");
  const { pending, error, run } = useAction();
  const code = ideaCode(idea, categories);
  const category = categories.find((c) => c.id === idea.categoryId);

  const apply = useCallback((result: Awaited<ReturnType<typeof loadIdeaDetail>>) => {
    if (result.error !== undefined) setLoadError(result.error);
    else {
      setDetail(result.detail);
      setLoadError(null);
    }
  }, []);
  const reload = useCallback(() => loadIdeaDetail(idea.id).then(apply, () => apply(UNREACHABLE)), [idea.id, apply]);

  // Again when the board changes what the window shows (a comment, a status, a vote of somebody else).
  useEffect(() => {
    let alive = true;
    loadIdeaDetail(idea.id).then(
      (result) => alive && apply(result),
      () => alive && apply(UNREACHABLE),
    );
    return () => {
      alive = false;
    };
  }, [idea.id, apply, idea.comments, idea.status, idea.votes, idea.categoryId]);

  const codeOfId = (id: string) => {
    const other = ideas.find((i) => i.id === id);
    return other ? ideaCode(other, categories) : null;
  };
  const after = (message?: string) => {
    if (message) onDone(message);
    void reload();
  };

  return (
    <Modal open onClose={onClose} title={`Idea ${code}`} wide>
      <div className="-mx-5 -my-4 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 px-5 py-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <CodeTag code={code} />
            <StatusPill status={idea.status} />
            <CategoryTag category={category} />
            <span className="ml-auto flex gap-0.5">
              {idea.canEdit && !editing && (
                <IconButton label="Edit" onClick={() => setEditing(true)}>
                  <Pencil className="size-4" strokeWidth={1.75} />
                </IconButton>
              )}
              {isTeam && (
                <IconButton label="Merge into another idea" onClick={() => onManage("merge")}>
                  <GitMerge className="size-4" strokeWidth={1.75} />
                </IconButton>
              )}
              {isTeam && idea.status !== "declined" && (
                <IconButton label="Split into a new idea" onClick={() => onManage("split")}>
                  <Split className="size-4" strokeWidth={1.75} />
                </IconButton>
              )}
              {idea.canDelete && (
                <IconButton label="Delete" danger onClick={() => onManage("delete")}>
                  <Trash2 className="size-4" strokeWidth={1.75} />
                </IconButton>
              )}
            </span>
          </div>

          {editing ? (
            <EditForm
              idea={idea}
              categories={categories}
              onCancel={() => setEditing(false)}
              onSaved={(m) => {
                setEditing(false);
                onDone(m);
              }}
            />
          ) : (
            <>
              <div className="flex items-start gap-3.5">
                <VoteBox idea={idea} big pending={pending} onVote={() => run(() => voteIdea(idea.id, !idea.voted))} />
                <div className="min-w-0">
                  <h3 className="mb-1.5 text-lg font-medium leading-snug">{idea.title}</h3>
                  <p className="whitespace-pre-line break-words leading-relaxed">{idea.details}</p>
                  {idea.mine && <p className="mt-2 text-xs text-nq-acc">Written by you</p>}
                </div>
              </div>
              {idea.canEdit && (
                <Hint icon={<Pencil className="size-3.5" strokeWidth={1.75} />}>
                  You can edit or delete it while it is Received or in Brainstorm and nobody else has voted or commented.
                </Hint>
              )}
              {idea.lockedForAuthor && (
                <Hint icon={<Lock className="size-3.5" strokeWidth={1.75} />}>
                  Other people have voted or commented, so you can no longer edit or delete this idea.
                </Hint>
              )}
              {idea.status === "declined" && (
                <p className="mt-3.5 rounded-[10px] bg-[#F3F3F0] px-3 py-2.5 text-[13px]">
                  <span className="font-medium">Declined.</span> {idea.declineReason ?? "No reason given."}
                </p>
              )}
            </>
          )}

          <FormError message={error} />

          <Response
            key={detail?.response ?? ""}
            text={detail?.response ?? null}
            at={detail?.responseAt ?? null}
            loading={!detail && !loadError}
            isTeam={isTeam}
            dates={dates}
            onSave={(text, done) =>
              run(
                () => setIdeaResponse(idea.id, text),
                (m) => {
                  done();
                  after(m);
                },
              )
            }
            pending={pending}
          />

          <section aria-label="Comments">
            <h4 className="mb-2 text-[13px] font-medium">Comments ({idea.comments})</h4>
            {loadError && <FormError message={loadError} />}
            {!detail && !loadError && <p className="text-[13px] text-nq-ink3">Loading...</p>}
            {detail && detail.comments.length === 0 && <p className="text-[13px] text-nq-ink3">No comments yet.</p>}
            {detail?.comments.map((c) => <CommentRow key={c.id} c={c} dates={dates} />)}
            <form
              className="mt-2.5 flex flex-col items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => commentIdea(idea.id, comment), () => {
                  setComment("");
                  void reload();
                });
              }}
            >
              <label htmlFor="idea-comment" className="sr-only">
                Add a comment
              </label>
              <textarea
                id="idea-comment"
                value={comment}
                maxLength={COMMENT_MAX}
                rows={2}
                placeholder="Add a comment"
                onChange={(e) => setComment(e.target.value)}
                className={textareaClass}
              />
              <Button type="submit" size="sm" disabled={pending || !comment.trim()}>
                Comment
              </Button>
            </form>
          </section>
        </div>

        <aside className="border-t border-nq-line bg-[#FAFAF8] px-[18px] py-4 md:rounded-br-[14px] md:border-l md:border-t-0">
          {isTeam ? (
            <TeamControls idea={idea} categories={categories} detail={detail} dates={dates} onManage={onManage} onDone={onDone} />
          ) : (
            <>
              <Data label="Status">
                <StatusPill status={idea.status} />
              </Data>
              <Data label="Category">
                <CategoryTag category={category} />
              </Data>
              <Data label="Votes">
                {idea.votes}
                {idea.voted && <span className="text-nq-ink3"> · you voted</span>}
                {!isOpen(idea.status) && <span className="text-nq-ink3"> · closed to votes</span>}
              </Data>
              <Data label="Created">{formatDate(idea.createdAt, dates.dateFormat, dates.timeZone)}</Data>
            </>
          )}
          {detail && detail.events.length > 0 && (
            <>
              <h4 className="mb-2 mt-[18px] text-[13px] font-medium">History</h4>
              <div className="text-[12.5px] text-nq-ink2">
                {detail.events.map((e) => (
                  <div key={e.id} className="border-t border-nq-line py-1.5 first:border-t-0">
                    <span className="font-medium text-nq-ink">{eventText(e, codeOfId)}</span>
                    <span className="block text-[11.5px] text-nq-ink3">
                      {formatDate(e.createdAt, dates.dateFormat, dates.timeZone)}
                      {e.actor ? ` · by ${e.actor}` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </aside>
      </div>
    </Modal>
  );
}

function Hint({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="mt-2.5 flex gap-1.5 rounded-lg bg-nq-page px-2.5 py-[7px] text-[12.5px] text-nq-ink2">
      <span className="mt-0.5">{icon}</span>
      {children}
    </p>
  );
}

function Data({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3.5">
      <div className="mb-1 text-xs text-nq-ink3">{label}</div>
      <div className="text-[13px]">{children}</div>
    </div>
  );
}

function CommentRow({ c, dates }: { c: IdeaComment; dates: IdeasDates }) {
  return (
    <div className="flex gap-2.5 border-t border-nq-line py-2.5 first-of-type:border-t-0">
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-medium",
          c.team ? "bg-nq-accbg text-nq-acc" : c.mine ? "bg-nq-okbg text-nq-ok" : "bg-[#EFEFEC] text-nq-ink3",
        )}
      >
        {c.team ? "N" : c.mine ? "Y" : <User className="size-3.5" strokeWidth={1.75} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[12.5px]">
          <span className="font-medium">{c.author}</span>
          <span className="ml-1.5 text-nq-ink3">{formatDateTime(c.createdAt, dates.dateFormat, dates.timeZone)}</span>
        </div>
        <p className={cn("mt-0.5 whitespace-pre-line break-words leading-relaxed", c.team && "rounded-lg bg-nq-accbg px-2.5 py-1.5")}>
          {c.body}
        </p>
      </div>
    </div>
  );
}

/** The NQSphere response: one text per idea, above the comments. Only the team writes it; everybody reads it. */
function Response({
  text,
  at,
  loading,
  isTeam,
  dates,
  pending,
  onSave,
}: {
  text: string | null;
  at: string | null;
  loading: boolean;
  isTeam: boolean;
  dates: IdeasDates;
  pending: boolean;
  onSave: (text: string, done: () => void) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text ?? "");
  return (
    <section aria-label={`${TEAM_NAME} response`} className="my-4 rounded-[10px] border border-[#B5D4F4] bg-nq-accbg px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[13px] font-medium text-nq-acc">
        {TEAM_NAME} response
        <span className="ml-1 font-normal text-nq-ink3">
          {loading ? "Loading..." : text ? (at ? formatDate(at, dates.dateFormat, dates.timeZone) : "") : "No response yet."}
        </span>
        {isTeam && !loading && !editing && (
          <span className="ml-auto">
            <IconButton label={text ? "Edit the response" : "Write the response"} onClick={() => setEditing(true)}>
              <Pencil className="size-4" strokeWidth={1.75} />
            </IconButton>
          </span>
        )}
      </div>
      {editing ? (
        <div className="mt-2 space-y-2">
          <textarea
            aria-label="Response"
            value={draft}
            maxLength={RESPONSE_MAX}
            rows={4}
            autoFocus
            onChange={(e) => setDraft(e.target.value)}
            className={textareaClass}
          />
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => {
                setEditing(false);
                setDraft(text ?? "");
              }}
            >
              Cancel
            </Button>
            <Button size="sm" disabled={pending} onClick={() => onSave(draft, () => setEditing(false))}>
              Save
            </Button>
          </div>
        </div>
      ) : (
        text && <p className="mt-1 whitespace-pre-line break-words leading-relaxed">{text}</p>
      )}
    </section>
  );
}

/** The right side for the NQSphere team. */
function TeamControls({
  idea,
  categories,
  detail,
  dates,
  onManage,
  onDone,
}: {
  idea: Idea;
  categories: IdeaCategory[];
  detail: IdeaDetail | null;
  dates: IdeasDates;
  onManage: (kind: ManageKind) => void;
  onDone: (message: string) => void;
}) {
  const { pending, error, run } = useAction();
  const choosable = categories.filter((c) => !c.archived || c.id === idea.categoryId);
  const roles = detail?.votesByRole ?? [];
  const most = Math.max(1, ...roles.map((r) => r.votes));
  return (
    <>
      <FormError message={error} />
      <Data label="Status">
        <select
          aria-label="Status"
          className={selectClass}
          value={idea.status}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.value as IdeaStatus;
            if (next === idea.status) return;
            if (next === "declined") onManage("decline");
            else run(() => setIdeaStatus(idea.id, next), onDone);
          }}
        >
          {IDEA_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </Data>
      <Data label="Category">
        <select
          aria-label="Category"
          className={selectClass}
          value={idea.categoryId ?? ""}
          disabled={pending}
          onChange={(e) => run(() => setIdeaCategory(idea.id, e.target.value || null), onDone)}
        >
          <option value="">No category</option>
          {choosable.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.archived ? " (archived)" : ""}
            </option>
          ))}
        </select>
      </Data>
      {isRoadmapStatus(idea.status) && (
        <label className="mb-3.5 flex cursor-pointer items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            className="size-[15px] accent-nq-acc"
            checked={idea.roadmapVisible}
            disabled={pending}
            onChange={(e) => run(() => setRoadmapVisible(idea.id, e.target.checked), onDone)}
          />
          Visible on the Roadmap
        </label>
      )}
      <Data label="Written by">{idea.author ?? "—"}</Data>
      <Data label={`Votes by role (${idea.votes})`}>
        {!detail ? (
          <span className="text-nq-ink3">Loading...</span>
        ) : roles.length === 0 ? (
          <span className="text-nq-ink3">No votes.</span>
        ) : (
          roles.map((r) => (
            <div key={r.role} className="mb-1 flex items-center gap-2 text-[12.5px]">
              <span className="w-24 truncate text-nq-ink2">{r.role}</span>
              <span className="h-[7px] rounded bg-nq-acc/70" style={{ width: `${Math.max(4, (r.votes / most) * 90)}px` }} />
              {r.votes}
            </div>
          ))
        )}
      </Data>
      <Data label="Created">{formatDate(idea.createdAt, dates.dateFormat, dates.timeZone)}</Data>
    </>
  );
}

/** The author changes her idea (Received or Brainstorm, nobody else voted or commented). */
function EditForm({
  idea,
  categories,
  onCancel,
  onSaved,
}: {
  idea: Idea;
  categories: IdeaCategory[];
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const [title, setTitle] = useState(idea.title);
  const [details, setDetails] = useState(idea.details);
  const [categoryId, setCategoryId] = useState(idea.categoryId ?? "");
  const { pending, error, run } = useAction();
  const choosable = categories.filter((c) => !c.archived || c.id === idea.categoryId);
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => editIdea(idea.id, { title, details, categoryId: categoryId || null }), onSaved);
      }}
    >
      <Field label="Title" htmlFor="edit-title">
        <Input id="edit-title" value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Details" htmlFor="edit-details">
        <textarea
          id="edit-details"
          value={details}
          maxLength={DETAILS_MAX}
          rows={5}
          onChange={(e) => setDetails(e.target.value)}
          className={textareaClass}
        />
      </Field>
      <Field label="Category" htmlFor="edit-category">
        <select id="edit-category" className={selectClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">No category</option>
          {choosable.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.archived ? " (archived)" : ""}
            </option>
          ))}
        </select>
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending}>
          Save
        </Button>
      </div>
    </form>
  );
}
