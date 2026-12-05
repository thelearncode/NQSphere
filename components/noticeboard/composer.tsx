"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, ImagePlus, Paperclip, Plus, Search, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { FILE_ACCEPT, uploadToFolder } from "@/lib/files/upload";
import { reachOf, savePost } from "@/lib/noticeboard/actions";
import {
  CONFIRM_TEXT,
  MAX_POST_FILES,
  noticeboardFolder,
  TITLE_MAX,
  type AudiencePick,
  type Confirm,
  type PostFile,
  type PostView,
  type Writer,
} from "@/lib/noticeboard/types";

// The window of writing, one for everybody (docs/base-updates.md, "La ventana de escribir"): the update on the left;
// to whom, from whom and the options on the right. What a person may not do does not show. The database checks it all
// again (public.noticeboard_save).

const keyOf = (a: AudiencePick) => `${a.kind}:${a.roleCode ?? ""}:${a.personId ?? ""}`;

/** Uploads one file to the Noticeboard folder of the service (the common upload, lib/files/upload.ts). */
const upload = (serviceId: string, original: File): Promise<PostFile | { error: string }> =>
  uploadToFolder(noticeboardFolder(serviceId), original);

function Toggle({ checked, onChange, label, children }: { checked: boolean; onChange: (v: boolean) => void; label: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-nq-line px-3 py-2.5">
      <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[#185FA5]" />
        <span className="font-medium">{label}</span>
      </label>
      {checked && children && <div className="mt-2 space-y-2 pl-[26px]">{children}</div>}
    </div>
  );
}

function AudiencePicker({
  writer,
  picked,
  onChange,
}: {
  writer: Writer;
  picked: AudiencePick[];
  onChange: (list: AudiencePick[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const has = new Set(picked.map(keyOf));
  const groups: AudiencePick[] = writer.wholeService
    ? [
        { kind: "everyone", label: "Everyone" },
        { kind: "staff", label: "All staff" },
        ...writer.roles.map((r): AudiencePick => ({ kind: "role", roleCode: r.code, label: `${r.name}s` })),
      ]
    : [
        { kind: "my_families", label: "My families" },
        { kind: "my_team", label: "My team" },
      ];
  const people = writer.people
    .filter((p) => !has.has(`person::${p.id}`))
    .filter((p) => !q.trim() || `${p.name} ${p.roles}`.toLowerCase().includes(q.trim().toLowerCase()))
    .slice(0, 50);
  const add = (a: AudiencePick) => {
    if (!has.has(keyOf(a))) onChange([...picked, a]);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {picked.map((a) => (
          <span key={keyOf(a)} className="inline-flex items-center gap-1 rounded-lg bg-nq-ink px-2.5 py-1 text-[13px] text-white">
            {a.kind === "person" ? null : <Users className="size-3.5" strokeWidth={1.75} />}
            {a.label}
            <button type="button" aria-label={`Remove ${a.label}`} onClick={() => onChange(picked.filter((x) => keyOf(x) !== keyOf(a)))} className="rounded p-0.5 hover:bg-white/20">
              <X className="size-3" strokeWidth={2} />
            </button>
          </span>
        ))}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-nq-line2 px-2.5 py-1 text-[13px] text-nq-ink2 hover:bg-nq-page"
        >
          <Plus className="size-3.5" strokeWidth={2} /> {picked.length ? "Add" : "Choose groups or people"}
        </button>
      </div>
      {open && (
        <div className="mt-2 rounded-lg border border-nq-line bg-white p-2.5">
          <p className="mb-1.5 text-xs text-nq-ink3">Groups</p>
          <div className="flex flex-wrap gap-1.5">
            {groups.map((g) => (
              <button
                key={keyOf(g)}
                type="button"
                disabled={has.has(keyOf(g))}
                onClick={() => add(g)}
                className="rounded-lg border border-nq-line2 px-2.5 py-1 text-[13px] hover:bg-nq-page disabled:opacity-40"
              >
                {g.label}
              </button>
            ))}
          </div>
          {writer.people.length > 0 && (
            <>
              <p className="mb-1.5 mt-3 text-xs text-nq-ink3">People</p>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 size-4 text-nq-ink3" strokeWidth={1.75} />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or role" className="pl-8" aria-label="Search people" />
              </div>
              <div className="mt-1.5 max-h-48 overflow-y-auto">
                {people.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => add({ kind: "person", personId: p.id, label: p.name })}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-nq-page"
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="shrink-0 text-xs text-nq-ink3">{p.roles}</span>
                  </button>
                ))}
                {!people.length && <p className="px-2 py-1.5 text-[13px] text-nq-ink3">Nobody found.</p>}
              </div>
            </>
          )}
          <div className="mt-2 text-right">
            <button type="button" onClick={() => setOpen(false)} className="text-[13px] font-medium text-nq-acc hover:underline">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Composer({
  open,
  onClose,
  onDone,
  writer,
  today,
  post,
  audience,
}: {
  open: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
  writer: Writer;
  today: string;
  /** The update to change; null = a new one. */
  post: PostView | null;
  /** Its destinations, when it is changed. */
  audience: AudiencePick[];
}) {
  return (
    <Modal open={open} onClose={onClose} title={post ? "Edit update" : "New update"} wide>
      <ComposerForm writer={writer} today={today} post={post} audience={audience} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

function ComposerForm({
  writer,
  today,
  post,
  audience: initialAudience,
  onClose,
  onDone,
}: {
  writer: Writer;
  today: string;
  post: PostView | null;
  audience: AudiencePick[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const { pending, error, setError, run } = useAction();
  const [title, setTitle] = useState(post?.title ?? "");
  const [body, setBody] = useState<unknown>(post?.body ?? null);
  const [files, setFiles] = useState<PostFile[]>(post?.files ?? []);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [asService, setAsService] = useState(post ? post.asService : writer.asService);
  const [confirmOn, setConfirmOn] = useState(Boolean(post?.confirm));
  const [confirm, setConfirm] = useState<Confirm>(post?.confirm ?? "seen");
  const [confirmBy, setConfirmBy] = useState(post?.confirmBy ?? "");
  const [pinOn, setPinOn] = useState(Boolean(post?.pinnedUntil));
  const [pinnedUntil, setPinnedUntil] = useState(post?.pinnedUntil ?? "");
  const [reactionsOn, setReactionsOn] = useState(post?.reactionsOn ?? true);
  const [audience, setAudience] = useState<AudiencePick[]>(initialAudience);
  const [reach, setReach] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const made = useRef<string[]>([]);
  useEffect(() => () => made.current.forEach((u) => URL.revokeObjectURL(u)), []);

  // How many people it reaches today, asked again when the destinations change.
  const audienceKey = useMemo(() => audience.map(keyOf).sort().join("|"), [audience]);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      if (!audience.length) return setReach(0);
      void reachOf(audience).then((n) => live && setReach(n));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- audienceKey stands for audience
  }, [audienceKey]);

  const published = post?.status === "published";
  const links = { ...(post?.links ?? {}), ...local };

  async function addFiles(list: FileList | null) {
    if (!list?.length) return;
    if (files.length + list.length > MAX_POST_FILES) return setError(`At most ${MAX_POST_FILES} files.`);
    setError(null);
    setUploading(true);
    for (const f of list) {
      const r = await upload(writer.serviceId, f);
      if ("error" in r) {
        setError(r.error);
        break;
      }
      const url = URL.createObjectURL(f);
      made.current.push(url);
      setLocal((m) => ({ ...m, [r.path]: url }));
      setFiles((x) => [...x, r]);
    }
    setUploading(false);
  }

  async function editorImage(file: File) {
    const r = await upload(writer.serviceId, file);
    if ("error" in r) return r;
    const url = URL.createObjectURL(file);
    made.current.push(url);
    return { path: r.path, url };
  }

  function save(send: boolean) {
    run(
      () =>
        savePost({
          id: post?.id ?? null,
          title,
          body,
          files,
          asService,
          confirm: confirmOn ? confirm : null,
          confirmBy: confirmOn ? confirmBy : "",
          pinnedUntil: pinOn ? pinnedUntil : "",
          reactionsOn,
          audience,
          send,
        }),
      onDone,
    );
  }

  const sendLabel = published ? "Save changes" : writer.direct ? "Publish" : "Send for approval";
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
      <div className="space-y-3">
        {post?.decisionComment && (post.status === "changes_requested" || post.status === "rejected") && (
          <p className="rounded-lg bg-nq-warnbg px-3 py-2 text-[13px] text-nq-warn">
            {post.status === "rejected" ? "Rejected" : "Changes requested"}
            {post.decidedByName ? ` by ${post.decidedByName}` : ""}: &ldquo;{post.decisionComment}&rdquo;
          </p>
        )}
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={TITLE_MAX}
          placeholder="Title"
          aria-label="Title"
          className="h-10 text-base font-medium"
        />
        <RichTextEditor
          initial={post?.body ?? null}
          links={post?.links ?? {}}
          onChange={setBody}
          uploadImage={editorImage}
          label="The update"
          minHeight={220}
        />
        <div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={uploading || files.length >= MAX_POST_FILES} onClick={() => fileRef.current?.click()}>
              <Paperclip strokeWidth={1.75} /> {uploading ? "Uploading..." : "Add PDF or photos"}
            </Button>
            <span className="text-xs text-nq-ink3">Up to {MAX_POST_FILES}. Photos show under the text.</span>
          </div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={FILE_ACCEPT}
            className="hidden"
            onChange={(e) => {
              void addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          {files.length > 0 && (
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {files.map((f) => (
                <li key={f.path} className="flex items-center gap-2 rounded-lg border border-nq-line px-2.5 py-1.5 text-[13px]">
                  {f.type.startsWith("image/") && links[f.path] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a local or signed link
                    <img src={links[f.path]} alt="" className="size-8 shrink-0 rounded object-cover" />
                  ) : f.type.startsWith("image/") ? (
                    <ImagePlus className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
                  ) : (
                    <FileText className="size-4 shrink-0 text-nq-bad" strokeWidth={1.75} />
                  )}
                  <span className="truncate">{f.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => setFiles((x) => x.filter((y) => y.path !== f.path))}
                    className="ml-auto rounded p-0.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
                  >
                    <X className="size-3.5" strokeWidth={2} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-[13px] text-nq-ink2">To</p>
          <AudiencePicker writer={writer} picked={audience} onChange={setAudience} />
          <p className="mt-1.5 text-xs text-nq-ink3">
            {reach === null ? " " : `Reaches ${reach} ${reach === 1 ? "person" : "people"} today. Who joins these groups later also sees it.`}
          </p>
        </div>

        {writer.asService && (
          <div>
            <p className="mb-1.5 text-[13px] text-nq-ink2">From</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { v: false, label: post && !post.asService ? post.authorName : writer.myName },
                { v: true, label: writer.serviceName },
              ].map((o) => (
                <button
                  key={String(o.v)}
                  type="button"
                  aria-pressed={asService === o.v}
                  onClick={() => setAsService(o.v)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-[13px]",
                    asService === o.v ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line2 hover:bg-nq-page",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-[13px] text-nq-ink2">Options</p>
          <Toggle checked={confirmOn} onChange={setConfirmOn} label="Ask them to confirm">
            {(["seen", "understood"] as Confirm[]).map((c) => (
              <label key={c} className="flex cursor-pointer items-center gap-2 text-[13px]">
                <input type="radio" name="confirm" checked={confirm === c} onChange={() => setConfirm(c)} className="accent-[#185FA5]" />
                {CONFIRM_TEXT[c].option}
              </label>
            ))}
            <label className="flex items-center gap-2 text-[13px] text-nq-ink2">
              By
              <input
                type="date"
                value={confirmBy}
                min={today}
                onChange={(e) => setConfirmBy(e.target.value)}
                className="h-8 rounded-md border border-nq-line2 px-2 text-[13px] text-nq-ink"
              />
              <span className="text-xs text-nq-ink3">(optional)</span>
            </label>
          </Toggle>
          <Toggle checked={pinOn} onChange={setPinOn} label="Pin to the top">
            <label className="flex items-center gap-2 text-[13px] text-nq-ink2">
              Until
              <input
                type="date"
                value={pinnedUntil}
                min={today}
                onChange={(e) => setPinnedUntil(e.target.value)}
                className="h-8 rounded-md border border-nq-line2 px-2 text-[13px] text-nq-ink"
              />
            </label>
          </Toggle>
          <Toggle checked={reactionsOn} onChange={setReactionsOn} label="Likes and comments" />
          {!reactionsOn && <p className="pl-1 text-xs text-nq-ink3">Nobody can like or comment on this update.</p>}
        </div>

        <FormError message={error} />
        {!writer.direct && !published && (
          <p className="text-xs text-nq-ink3">It goes to Approvals first: it shows on the Noticeboard once it is approved.</p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-nq-line pt-3">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          {!published && (
            <Button type="button" variant="outline" onClick={() => save(false)} disabled={pending || uploading}>
              Save draft
            </Button>
          )}
          <Button type="button" onClick={() => save(true)} disabled={pending || uploading}>
            {pending ? "Saving..." : sendLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
