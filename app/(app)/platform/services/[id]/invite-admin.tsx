"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";
import { Notice } from "@/components/app-shell/form-parts";
import { AddPersonForm } from "@/components/people/add-person-form";
import type { Option } from "@/lib/people/types";

/** Add the admin of this service: the same form as in Users, with the service and the role already chosen. The invitation goes later, from their file. */
export function InviteAdminButton({ service, role }: { service: Option; role: Option }) {
  const router = useRouter();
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
        Add {role.label.toLowerCase()}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Add ${role.label.toLowerCase()}`}>
        <AddPersonForm
          services={[service]}
          roles={[role]}
          onCancel={() => setOpen(false)}
          onSaved={(message, id) => {
            setOpen(false);
            setNotice(message);
            // To the file of the new admin, to check what they can open before inviting.
            if (id) router.push(`/platform/users/${id}`);
          }}
        />
      </Modal>
    </>
  );
}
