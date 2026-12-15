"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, Eye, History, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList } from "@/components/list/data-list";
import { AccessWindow } from "@/components/procedures/access-window";
import { PrintProcedureButton, type ProcedurePaper } from "@/components/procedures/print-procedure";
import { setProcedureArchived } from "@/lib/procedures/actions";
import type { RoleOption } from "@/lib/procedures/read";

// The buttons of one procedure.

export type ProcedureHistoryRow = { id: string; version: number; date: string; dateText: string; by: string; note: string };

export function ProcedureActions({
  base,
  target,
  procedureRef,
  roleOptions,
  manages,
  archived,
  hasDraft,
  history,
  paper,
}: {
  /** Where these screens live (lib/procedures/scope.ts). */
  base: string;
  /** With `serviceId` when it is NQSphere looking at a service. */
  target: { serviceId?: string; id: string | null; appKey: string | null; title: string; area: string; roles: string[] };
  procedureRef: string;
  roleOptions: RoleOption[];
  manages: boolean;
  archived: boolean;
  hasDraft: boolean;
  history: ProcedureHistoryRow[];
  paper: ProcedurePaper | null;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState<"history" | "access" | "archive" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  // NQSphere writes the ones of the app and only reads the service's own.
  const platform = target.serviceId !== undefined;
  const writes = manages && (!platform || target.appKey !== null);
  const done = (message: string) => {
    setNotice(message);
    setAsk(null);
  };

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-4 flex flex-wrap gap-2">
        {manages && history.length > 0 && (
          <Button size="sm" variant="outline" onClick={() => setAsk("history")}>
            <History />
            Versions
          </Button>
        )}
        {paper && <PrintProcedureButton paper={paper} />}
        {writes && !archived && (
          <>
            <Button size="sm" variant="outline" onClick={() => setAsk("access")}>
              <Eye />
              Who can see it
            </Button>
            <Button asChild size="sm">
              <Link href={`${base}/${procedureRef}/edit`}>
                <Pencil />
                {hasDraft ? "Continue the draft" : "Edit"}
              </Link>
            </Button>
          </>
        )}
        {manages && !platform && !target.appKey && target.id && !archived && (
          <Button size="sm" variant="ghost" onClick={() => setAsk("archive")}>
            <Archive />
            Archive
          </Button>
        )}
        {manages && !platform && archived && target.id && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setProcedureArchived(target.id!, false), done)}>
            <RotateCcw />
            Restore
          </Button>
        )}
      </div>
      {ask === null && <FormError message={error} />}

      <Modal open={ask === "history"} onClose={() => setAsk(null)} title="Versions" wide>
        <DataList
          id="procedure-history"
          noun={["version", "versions"]}
          empty="Nothing published yet."
          columns={[
            { key: "version", label: "Version", type: "number" },
            { key: "date", label: "Published", type: "date" },
            { key: "by", label: "By" },
            { key: "note", label: "What changed" },
          ]}
          rows={history.map((h) => ({
            id: h.id,
            onClick: () => {
              setAsk(null);
              router.push(`${base}/${procedureRef}?v=${h.id}`);
            },
            cells: {
              version: { value: h.version },
              date: { value: h.date, show: h.dateText },
              by: { value: h.by },
              note: { value: h.note },
            },
          }))}
        />
      </Modal>

      <AccessWindow target={ask === "access" ? target : null} options={roleOptions} onClose={() => setAsk(null)} />

      <Modal open={ask === "archive"} onClose={() => setAsk(null)} title="Archive this procedure">
        <p className="text-sm">Nobody but who manages the procedures will see it. You can restore it.</p>
        <FormError message={error} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setAsk(null)}>
            Cancel
          </Button>
          <Button disabled={pending} onClick={() => run(() => setProcedureArchived(target.id!, true), done)}>
            Archive
          </Button>
        </div>
      </Modal>
    </>
  );
}
