"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";
import { Notice } from "@/components/app-shell/form-parts";
import { EditLinkForm } from "@/components/children/people-panel";
import type { PersonOfChild } from "@/lib/children/read";

// What an adult may do for ONE of their children, opened from their own file in Parents (Irene, 16/12/2026: it makes no
// sense to change it only from the child's file). The same window and the same action as People in the child's file.

export function EditLinkButton({ childId, childName, person }: { childId: string; childName: string; person: PersonOfChild }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={`Change what ${person.firstName} may do for ${childName}`}
        aria-label={`Change what ${person.firstName} may do for ${childName}`}
        className="rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
      >
        <Pencil className="size-4" strokeWidth={1.75} />
      </button>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Modal open={open} onClose={() => setOpen(false)} title={`${person.firstName} and ${childName}`}>
        {/* The button sits in a table cell aligned to the right: the window must not inherit it. */}
        <div className="text-left">
          <EditLinkForm
            childId={childId}
            childName={childName}
            person={person}
            inFile
            onDone={(message) => {
              setOpen(false);
              if (message) setNotice(message);
            }}
          />
        </div>
      </Modal>
    </>
  );
}
