"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { PeoplePicker } from "@/components/chat/people-picker";
import { createGroup, openChat } from "@/lib/chat/actions";
import { GROUP_NAME_MAX, type ChatPerson } from "@/lib/chat/types";

// New chat (boceto #new): "With a person" opens the direct chat with someone of staff, or the chat of a parent;
// "New group" makes a group of staff (parents are never in groups, docs/base-chat.md point 7).

export function NewChat({ open, onClose, people, serviceName }: { open: boolean; onClose: () => void; people: ChatPerson[]; serviceName: string }) {
  const [tab, setTab] = useState<"person" | "group">("person");
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const router = useRouter();
  const { pending, error, run } = useAction();

  function close() {
    setTab("person");
    setName("");
    setPicked(new Set());
    onClose();
  }

  const go = (id: string) => {
    close();
    router.push(`/chats?c=${id}`);
  };

  return (
    <Modal open={open} onClose={close} title="New chat">
      <div className="mb-3 inline-flex gap-0.5 rounded-[9px] border border-nq-line2 bg-white p-0.5">
        {(
          [
            ["person", "With a person"],
            ["group", "New group"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn("rounded-[7px] px-3.5 py-[5px] text-[13px]", tab === key ? "bg-nq-ink text-white" : "text-nq-ink2 hover:bg-nq-page")}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "person" ? (
        <>
          <PeoplePicker
            people={people}
            serviceName={serviceName}
            onPick={(p) => !pending && run(() => openChat({ kind: p.kind === "parent" ? "parent" : "direct", personId: p.id }), go)}
          />
          {people.some((p) => p.kind === "parent") && (
            <p className="mt-3 text-xs text-nq-ink3">A parent has one chat with all the educators of her children; it opens that chat.</p>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <Field label="Name of the group" htmlFor="chat-group-name">
            <Input id="chat-group-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={GROUP_NAME_MAX} placeholder="For example Bunbury educators" />
          </Field>
          <PeoplePicker
            people={people.filter((p) => p.kind !== "parent")}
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
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-nq-ink3">{picked.size} chosen · only staff can be in groups</span>
            <Button type="button" disabled={pending} onClick={() => run(() => createGroup(name, [...picked]), go)}>
              Create group
            </Button>
          </div>
        </div>
      )}
      <div className="mt-2">
        <FormError message={error} />
      </div>
    </Modal>
  );
}
