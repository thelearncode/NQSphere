"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { Panel } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { addAiCredit } from "@/lib/ai-credit/actions";
import type { AiCredit } from "@/lib/ai-credit/read";
import { money } from "@/lib/billing/money";

// The AI credit of a person, the same piece in My profile (their own) and in the file of a person on the platform
// (with "Add credit"). docs/base-ai-credit.md.

const COLUMNS: ListColumn[] = [
  { key: "when", label: "Date", type: "date" },
  { key: "movement", label: "Movement" },
  { key: "details", label: "Details" },
  { key: "amount", label: "Amount", type: "number", align: "right" },
];

export function AiCreditSection({ credit, addFor }: { credit: AiCredit | null; addFor?: { userId: string; name: string } }) {
  const [adding, setAdding] = useState<string | null>(null); // the reference of the open window
  const [notice, setNotice] = useState<string | null>(null);

  if (!credit) return <Panel className="text-sm text-nq-ink3">AI credit is not available right now.</Panel>;

  const rows: ListRow[] = credit.movements.map((m) => ({
    id: m.id,
    cells: {
      when: { value: m.day, show: m.when, text: m.when },
      movement: { value: m.movement },
      details: { value: m.details },
      amount: {
        value: m.cents / 100,
        show: <span className={m.cents > 0 ? "text-nq-ok" : undefined}>{money(m.cents / 100)}</span>,
        text: money(m.cents / 100),
      },
    },
  }));

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="mb-3 flex flex-wrap items-center gap-3">
        <div>
          <p className="text-3xl font-medium">{money(credit.balanceCents / 100)}</p>
          <p className="text-xs text-nq-ink3">
            {addFor ? "Balance" : "Your balance. Adding credit online is not available yet."}
          </p>
        </div>
        {addFor && (
          <Button className="ml-auto" onClick={() => setAdding(crypto.randomUUID())}>
            Add credit
          </Button>
        )}
      </Panel>
      {/* Closed until wanted: a long list would push the rest of the page down (Irene, 09/12/2026). */}
      <details className="group">
        <summary className="mb-3 flex w-fit cursor-pointer list-none items-center gap-1.5 text-sm text-nq-acc [&::-webkit-details-marker]:hidden">
          <ChevronRight className="size-4 transition-transform group-open:rotate-90" strokeWidth={1.75} />
          Movements ({rows.length})
        </summary>
        <DataList
          id="ai-credit"
          columns={COLUMNS}
          rows={rows}
          noun={["movement", "movements"]}
          empty="No movements yet."
        />
      </details>
      {addFor && (
        <Modal open={adding !== null} onClose={() => setAdding(null)} title={`Add AI credit to ${addFor.name}`}>
          {adding && (
            <AddForm
              userId={addFor.userId}
              reference={adding}
              onClose={() => setAdding(null)}
              onDone={(message) => {
                setAdding(null);
                setNotice(message);
              }}
            />
          )}
        </Modal>
      )}
    </>
  );
}

function AddForm({
  userId,
  reference,
  onClose,
  onDone,
}: {
  userId: string;
  reference: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const { pending, error, run } = useAction();

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addAiCredit({ userId, amount, note, reference }), onDone);
      }}
    >
      <Field label="Amount ($)" htmlFor="ai-amount" hint="A negative amount takes credit away, to correct a mistake.">
        <Input id="ai-amount" inputMode="decimal" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <Field label="Note (the person sees it)" htmlFor="ai-note">
        <Input id="ai-note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || !amount.trim()}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  );
}
