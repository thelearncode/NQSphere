"use client";

import { useState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Notice } from "@/components/app-shell/form-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { AddPersonForm } from "@/components/people/add-person-form";
import { ImportPeople } from "@/components/people/import-people";
import { InvitationButton } from "@/components/people/invitation-button";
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
  const [inviting, setInviting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const columns: ListColumn[] = [
    { key: "name", label: "Name" },
    ...(services ? [{ key: "service", label: "Service" }] : []),
    { key: "roles", label: "Roles" },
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
      status: {
        value: STATUS[u.status].label,
        show: (
          <div className="flex flex-wrap gap-1">
            <Pill tone={STATUS[u.status].tone}>{STATUS[u.status].label}</Pill>
            {u.warnings?.map((w) => (
              <Pill key={w} tone="warn">
                {w}
              </Pill>
            ))}
          </div>
        ),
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
        actions={
          (actions || canInvite) && (
            <>
              {actions}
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
          onSaved={(message) => {
            setInviting(false);
            setNotice(message);
          }}
        />
      </Modal>
    </>
  );
}
