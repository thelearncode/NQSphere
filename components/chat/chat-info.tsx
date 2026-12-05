"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, FileText, LogOut, Pencil, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { PeoplePicker } from "@/components/chat/people-picker";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { addMembers, leaveGroup, loadFiles, removeMember, renameGroup, setMuted } from "@/lib/chat/actions";
import { GROUP_NAME_MAX, type ChatDetail, type ChatPerson, type GroupFile } from "@/lib/chat/types";

// The panel beside a conversation (boceto #group): who is in it and its files, both with the common list
// (components/list/data-list.tsx), and for groups Mute, Rename, Add people and Leave.

type Dates = { dateFormat: DateFormat; timeZone: string };

const dayOf = (iso: string, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(iso));

export function ChatInfo({
  detail,
  myId,
  people,
  serviceName,
  dates,
  onClose,
}: {
  detail: ChatDetail;
  myId: string;
  people: ChatPerson[];
  serviceName: string;
  dates: Dates;
  onClose: () => void;
}) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  const [files, setFiles] = useState<GroupFile[] | null>(null);
  const [filesError, setFilesError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [name, setName] = useState(detail.name ?? "");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const group = detail.kind === "group";

  useEffect(() => {
    let live = true;
    loadFiles(detail.id).then((r) => {
      if (!live) return;
      if ("error" in r) setFilesError(r.error);
      else setFiles(r.files);
    });
    return () => {
      live = false;
    };
  }, [detail.id]);

  const memberColumns: ListColumn[] = [
    { key: "name", label: "Name" },
    { key: "role", label: "Role" },
    ...(detail.kind === "parent" ? [{ key: "since", label: "In the chat since", type: "date" as const }] : []),
    ...(group && detail.canManage ? [{ key: "remove", label: "", className: "w-10" }] : []),
  ];
  const memberRows: ListRow[] = detail.members.map((m) => ({
    id: m.id,
    cells: {
      name: { value: m.name, show: m.id === myId ? `${m.name} (you)` : m.name },
      role: { value: m.isAdmin ? `${m.role} · manages` : m.role },
      since: m.addedAt
        ? { value: m.addedAt.slice(0, 10), show: formatDate(m.addedAt.slice(0, 10), dates.dateFormat, dates.timeZone) }
        : { value: null, show: m.role === "Parent" ? "" : "Always" },
      remove: {
        show:
          m.id !== myId ? (
            <button
              type="button"
              aria-label={`Remove ${m.name}`}
              onClick={() => run(() => removeMember(detail.id, m.id))}
              className="rounded p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-bad"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          ) : null,
      },
    },
  }));

  const fileColumns: ListColumn[] = [
    { key: "name", label: "File" },
    { key: "from", label: "From" },
    { key: "date", label: "Date", type: "date" },
  ];
  const fileRows: ListRow[] = (files ?? []).map((f, i) => {
    const day = dayOf(f.at, dates.timeZone);
    return {
      id: `${f.messageId}-${i}`,
      cells: {
        name: {
          value: f.name,
          show: (
            <a
              href={f.url ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-[180px] items-center gap-1.5 text-nq-acc hover:underline"
            >
              <FileText className="size-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{f.name}</span>
            </a>
          ),
        },
        from: { value: f.senderName },
        date: { value: day, show: formatDate(f.at, dates.dateFormat, dates.timeZone) },
      },
    };
  });

  const inGroup = new Set(detail.members.map((m) => m.id));

  return (
    <aside className="flex min-h-0 flex-col overflow-y-auto border-l border-nq-line bg-white">
      <div className="flex items-center justify-between border-b border-nq-line px-4 py-3">
        <h2 className="text-sm font-medium">{group ? "Group info" : detail.kind === "parent" ? "Chat info" : "Files"}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-nq-ink3 hover:bg-nq-hover">
          <X className="size-4" strokeWidth={1.75} />
        </button>
      </div>
      <div className="space-y-5 p-4">
        {group && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => run(() => setMuted(detail.id, !detail.muted))}>
              {detail.muted ? <Bell strokeWidth={1.75} /> : <BellOff strokeWidth={1.75} />} {detail.muted ? "Unmute" : "Mute"}
            </Button>
            {detail.canManage && (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => setRenaming(true)}>
                  <Pencil strokeWidth={1.75} /> Rename
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setAdding(true)}>
                  <UserPlus strokeWidth={1.75} /> Add people
                </Button>
              </>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => setLeaving(true)}>
              <LogOut strokeWidth={1.75} /> Leave
            </Button>
          </div>
        )}
        {group && detail.muted && <p className="text-xs text-nq-ink3">Muted: it does not count on the Chats ball unless someone mentions you.</p>}
        {detail.kind === "parent" && (
          <p className="text-xs text-nq-ink3">
            The coordinators and the Service Admin of {serviceName || "the service"} can read this chat. A new educator sees it from the day she
            starts with the children.
          </p>
        )}
        <FormError message={error} />

        {detail.kind !== "direct" && (
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-nq-ink3">Members</p>
            <DataList id="members" columns={memberColumns} rows={memberRows} empty="Nobody yet." noun={["person", "people"]} search={false} />
          </div>
        )}

        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-nq-ink3">Files</p>
          {filesError ? (
            <FormError message={filesError} />
          ) : files === null ? (
            <p className="text-[13px] text-nq-ink3">Loading...</p>
          ) : (
            <DataList id="files" columns={fileColumns} rows={fileRows} empty="No files yet." noun={["file", "files"]} search={false} />
          )}
        </div>
      </div>

      <Modal open={renaming} onClose={() => setRenaming(false)} title="Rename the group">
        <div className="space-y-3">
          <Field label="Name of the group" htmlFor="chat-rename">
            <Input id="chat-rename" value={name} onChange={(e) => setName(e.target.value)} maxLength={GROUP_NAME_MAX} />
          </Field>
          <FormError message={error} />
          <div className="flex justify-end">
            <Button type="button" disabled={pending} onClick={() => run(() => renameGroup(detail.id, name), () => setRenaming(false))}>
              Save
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add people">
        <div className="space-y-3">
          <PeoplePicker
            people={people.filter((p) => p.kind !== "parent" && !inGroup.has(p.id))}
            serviceName={serviceName}
            multiple
            picked={picked}
            onPick={(p) =>
              setPicked((s) => {
                const next = new Set(s);
                if (next.has(p.id)) next.delete(p.id);
                else next.add(p.id);
                return next;
              })
            }
          />
          <FormError message={error} />
          <div className="flex justify-end">
            <Button
              type="button"
              disabled={pending || !picked.size}
              onClick={() =>
                run(
                  () => addMembers(detail.id, [...picked]),
                  () => {
                    setPicked(new Set());
                    setAdding(false);
                  },
                )
              }
            >
              Add {picked.size || ""}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={leaving} onClose={() => setLeaving(false)} title="Leave the group">
        <p className="text-sm">You will not see this group any more. Someone who manages it can add you again.</p>
        <div className="mt-3">
          <FormError message={error} />
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setLeaving(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={pending} onClick={() => run(() => leaveGroup(detail.id), () => router.push("/chats"))}>
            Leave
          </Button>
        </div>
      </Modal>
    </aside>
  );
}
