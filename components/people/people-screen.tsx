"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Notice } from "@/components/app-shell/form-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { AddPersonForm } from "@/components/people/add-person-form";
import { ImportPeople } from "@/components/people/import-people";
import { InvitationButton } from "@/components/people/invitation-button";
import { SendAll } from "@/components/people/send-all";
import { STATUS, type Option, type UserRow } from "@/lib/people/types";

/**
 * A list of people (the common list: sort and filter in every column, docs/base-listas.md) and the invitation of new
 * ones. Platform -> Users: every service (with the Service column). The Team: one service (services null), invite only
 * if canInvite.
 */
export function PeopleScreen({
  users,
  services,
  roles,
  basePath,
  canInvite,
  inviteLabel,
  emptyText,
  actions,
  importRoles,
}: {
  users: UserRow[];
  services: Option[] | null;
  roles: Option[];
  /** Where the file of each person opens: `${basePath}/<id>`. */
  basePath: string;
  canInvite: boolean;
  inviteLabel: string;
  emptyText: string;
  /** More buttons next to the invitation (The Team: "Who works with whom"). */
  actions?: React.ReactNode;
  /** The Team: the roles an Excel can add (Import from Excel and its information button). Missing = no import. */
  importRoles?: Option[];
}) {
  const router = useRouter();
  const [inviting, setInviting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The people the list shows now (after its filters and search): "Send to all shown" follows them.
  const [shownIds, setShownIds] = useState<string[]>([]);
  const shown = new Set(shownIds);
  const toInvite = users.filter((u) => u.status === "not_invited" && shown.has(u.id));

  const columns: ListColumn[] = [
    { key: "name", label: "Name" },
    ...(services ? [{ key: "service", label: "Service" }] : []),
    { key: "roles", label: "Roles" },
    ...(users.some((u) => u.coordinators) ? [{ key: "coordinators", label: "Coordinator" }] : []),
    { key: "status", label: "Status" },
    { key: "actions", label: "", align: "right" },
  ];
  const rows: ListRow[] = users.map((u) => ({
    id: u.id,
    cells: {
      name: {
        value: u.fullName,
        also: u.email,
        show: (
          <Link href={`${basePath}/${u.id}`} className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-xs font-medium text-nq-acc">
              {u.initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{u.fullName}</span>
              <span className="block truncate text-xs text-nq-ink3">{u.email}</span>
            </span>
          </Link>
        ),
      },
      service: { value: u.serviceName ?? "Platform", show: <span className="text-nq-ink2">{u.serviceName ?? "Platform"}</span> },
      roles: {
        value: u.roles,
        show: (
          <div className="flex flex-wrap gap-1">
            {u.roles.length > 0 ? u.roles.map((r) => <Pill key={r}>{r}</Pill>) : <span className="text-xs text-nq-ink3">No role</span>}
          </div>
        ),
      },
      coordinators: {
        // Only educators and assistants have one; an archived person does not need one.
        value: u.coordinators ? (u.coordinators.length ? u.coordinators : u.status === "archived" ? "" : "No coordinator yet") : "",
        show: !u.coordinators ? null : u.coordinators.length ? (
          <span className="text-nq-ink2">{u.coordinators.join(", ")}</span>
        ) : u.status === "archived" ? null : (
          <Pill tone="warn">No coordinator yet</Pill>
        ),
      },
      status: {
        value: STATUS[u.status].label,
        show: <Pill tone={STATUS[u.status].tone}>{STATUS[u.status].label}</Pill>,
      },
      actions: {
        show:
          canInvite && (u.status === "invited" || u.status === "not_invited") ? (
            <InvitationButton userId={u.id} status={u.status} />
          ) : null,
      },
    },
  }));

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <DataList
        id="people"
        columns={columns}
        rows={rows}
        empty={emptyText}
        noun={["person", "people"]}
        onShown={setShownIds}
        actions={
          (actions || canInvite) && (
            <>
              {actions}
              {canInvite && (
                <SendAll
                  ids={toInvite.map((u) => u.id)}
                  names={Object.fromEntries(users.map((u) => [u.id, u.email]))}
                  onDone={setNotice}
                />
              )}
              {canInvite && importRoles && importRoles.length > 0 && <ImportPeople roles={importRoles} onDone={setNotice} />}
              {canInvite && (
                <Button onClick={() => setInviting(true)}>
                  <UserPlus className="size-4" strokeWidth={1.75} />
                  {inviteLabel}
                </Button>
              )}
            </>
          )
        }
      />

      <Modal open={inviting} onClose={() => setInviting(false)} title={inviteLabel}>
        <AddPersonForm
          services={services}
          roles={roles}
          onCancel={() => setInviting(false)}
          onSaved={(message, id) => {
            setInviting(false);
            setNotice(message);
            // Straight to the file of the person, to go on filling it (Irene, 19/12/2026).
            if (id) router.push(`${basePath}/${id}`);
          }}
        />
      </Modal>
    </>
  );
}
