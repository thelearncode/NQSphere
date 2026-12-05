"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";
import { Notice } from "@/components/app-shell/form-parts";
import { InviteForm } from "@/components/people/invite-form";
import type { Option } from "@/lib/people/types";

/** Invite the admin of this service: the same invitation as in Users, with the service and the role already chosen. */
export function InviteAdminButton({ service, role }: { service: Option; role: Option }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 py-1 text-sm text-nq-acc hover:underline"
      >
        <UserPlus className="size-4" strokeWidth={1.75} />
        Invite {role.label.toLowerCase()}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Invite ${role.label.toLowerCase()}`}>
        <InviteForm
          services={[service]}
          roles={[role]}
          onCancel={() => setOpen(false)}
          onSent={(message) => {
            setOpen(false);
            setNotice(message);
          }}
        />
      </Modal>
    </>
  );
}
