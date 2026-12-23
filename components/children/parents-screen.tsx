"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Segmented } from "@/components/app-shell/segmented";
import { ArchiveButton } from "@/components/children/archive-button";
import { Initials } from "@/components/children/children-screen";
import { AppPill } from "@/components/children/app-pill";
import { inviteContacts } from "@/lib/children/actions";
import type { ContactListRow } from "@/lib/children/read";
import { relationshipLabel, TICKS } from "@/lib/children/types";

/**
 * Master Data -> Parents: the other door to the adults of the children (docs/base-ninos-padres.md, point 1). Nobody is
 * added here: an adult is added from a child, where you say what they may do. Here you look someone up, see their
 * children and invite them to the app.
 */
export function ParentsScreen({ rows }: { rows: ContactListRow[] }) {
  const [showArchived, setShowArchived] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const router = useRouter();
  const { pending, error, run } = useAction();
  const shown = rows.filter((r) => r.archived === showArchived);
  const archivedCount = rows.filter((r) => r.archived).length;
  const canArchive = rows.some((r) => r.canEdit);
  // Parents and guardians with an email and no login, that the person may invite.
  const toInvite = rows.filter((r) => !r.archived && r.canEdit && r.isParent && r.email && r.login.state === "none");

  const columns: ListColumn[] = [
    { key: "name", label: "Name" },
    { key: "type", label: "Type" },
    { key: "of", label: "Of" },
    { key: "phone", label: "Phone" },
    { key: "email", label: "Email" },
    { key: "app", label: "App" },
    ...(canArchive ? [{ key: "buttons", label: "" }] : []),
  ];
  const listRows: ListRow[] = shown.map((r) => {
    const name = `${r.firstName} ${r.lastName}`.trim();
    const of = ofText(r);
    return {
      id: r.id,
      onClick: () => router.push(`/master-data/parents/${r.id}`),
      cells: {
        name: {
          value: name,
          show: (
            <Link href={`/master-data/parents/${r.id}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-3">
              <Initials name={name} />
              <span className="font-medium">{name}</span>
            </Link>
          ),
        },
        type: { value: r.isParent ? "Parent or guardian" : "Other contact" },
        of: { value: of, show: <span className="text-nq-ink2">{of || "—"}</span> },
        phone: { value: r.phone, show: <span className="whitespace-nowrap">{r.phone || "—"}</span> },
        email: { value: r.email, show: r.email || <span className="text-nq-ink3">—</span> },
        app: {
          value: r.isParent ? (r.login.state === "in" ? "In the app" : r.login.state === "invited" ? "Invited" : r.email ? "Not invited" : "No email") : "Not a parent",
          show: r.isParent ? <AppPill login={r.login} email={r.email} /> : <span className="text-xs text-nq-ink3">Not a parent</span>,
        },
        buttons: { show: r.canEdit ? <ArchiveButton kind="contact" id={r.id} name={name} archived={r.archived} /> : null },
      },
    };
  });

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <DataList
        id="parents"
        columns={columns}
        rows={listRows}
        empty={showArchived ? "Nobody archived." : "Nobody yet. Adults are added from a child's file."}
        noun={["person", "people"]}
        output={{ title: "Parents", fileName: "parents" }}
        actions={
          <>
          <Segmented
            options={[
              { key: "active", label: "Active" },
              { key: "archived", label: "Archived", count: archivedCount },
            ]}
            value={showArchived ? "archived" : "active"}
            onChange={(v) => setShowArchived(v === "archived")}
          />
          {toInvite.length > 0 && (
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Send the invitation to the app to ${toInvite.map((r) => `${r.firstName} ${r.lastName}`.trim()).join(", ")}?`)) {
                  run(() => inviteContacts(toInvite.map((r) => r.id)), setNotice);
                }
              }}
            >
              <Send className="size-4" strokeWidth={1.75} />
              {pending ? "Sending..." : `Invite the ${toInvite.length} not in the app`}
            </Button>
          )}
          </>
        }
      />
      <FormError message={error} />
    </>
  );
}

/** "Mother of Leo and Ruby", or for an adult who only collects, "Grandparent of Leo · emergency, collects". */
function ofText(r: ContactListRow): string {
  const groups = new Map<string, string[]>();
  for (const c of r.children) {
    const rel = relationshipLabel(c.link);
    groups.set(rel, [...(groups.get(rel) ?? []), c.firstName]);
  }
  const and = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
  const text = [...groups].map(([rel, names]) => `${rel} of ${and(names)}`).join(" · ");
  if (r.isParent || r.children.length === 0) return text;
  const does = TICKS.filter((t) => t.key !== "parent_guardian" && r.children.some((c) => c.link[t.key])).map((t) => t.short.toLowerCase());
  return does.length ? `${text} · ${does.join(", ")}` : text;
}
