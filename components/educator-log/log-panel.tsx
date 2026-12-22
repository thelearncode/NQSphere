"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { SearchSelect } from "@/components/app-shell/search-select";
import { cn } from "@/lib/utils";
import { listEducators, saveEntry, saveTask, sendEmailToEducator } from "@/lib/educator-log/actions";
import { EVIDENCE, type EducatorOption, type Evidence, type Kind } from "@/lib/educator-log/types";
import type { LogOpen } from "@/components/educator-log/log-events";

type Choice = Kind | "task";

// Step 1 the educator, step 2 what it is, step 3 the details (mockup nqsphere-educator-log.html). The same form for every
// role that can use it and from every place: only what is already known is filled in.
const CHOICES: { value: Choice; label: string }[] = [
  { value: "note", label: "Note" },
  { value: "situation", label: "Situation" },
  { value: "clarify", label: "To clarify" },
  { value: "email", label: "Email" },
  { value: "call", label: "Phone call" },
  { value: "meeting", label: "Meeting" },
  { value: "other", label: "Other" },
  { value: "task", label: "To do for her" },
];

export function LogPanel({ today, preset, onClose }: { today: string; preset: LogOpen; onClose: () => void }) {
  const [educators, setEducators] = useState<EducatorOption[] | null>(null);
  const [educatorId, setEducatorId] = useState(preset.educatorId ?? "");
  const [choice, setChoice] = useState<Choice>(preset.kind ?? "note");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [on, setOn] = useState(today);
  const [until, setUntil] = useState("");
  const [confidential, setConfidential] = useState(false);
  const [mode, setMode] = useState<"send" | "log">("send");
  const [due, setDue] = useState("");
  const [evidence, setEvidence] = useState<Evidence>("none");
  const [saved, setSaved] = useState<string | null>(null);
  const { pending, error, setError, run } = useAction();

  useEffect(() => {
    let live = true;
    void listEducators().then((list) => {
      if (!live) return;
      setEducators(list);
      // One educator only: nobody has to choose.
      if (!preset.educatorId && list.length === 1) setEducatorId(list[0].id);
    });
    return () => {
      live = false;
    };
  }, [preset.educatorId]);

  const name = educators?.find((e) => e.id === educatorId)?.name ?? preset.educatorName ?? "her";
  const first = name.split(" ")[0] || "her";
  // "Other" is a note (Irene, 20/12/2026): a contact is an email, a call or a meeting.
  const isNote = choice === "note" || choice === "situation" || choice === "clarify" || choice === "other";
  const isContact = choice === "call" || choice === "meeting";

  function submit() {
    if (!educatorId) return setError("Choose the educator.");
    if (choice === "task") {
      return run(
        () => saveTask({ educatorId, title, details: body, due, evidence }),
        (m) => setSaved(m),
      );
    }
    if (choice === "email" && mode === "send") {
      return run(
        () => sendEmailToEducator({ educatorId, subject: title, message: body }),
        (m) => setSaved(m),
      );
    }
    run(
      () => saveEntry({ educatorId, kind: choice, title, body, happenedOn: on, confidential, untilOn: until }),
      (m) => setSaved(m),
    );
  }

  if (saved) {
    return (
      <div className="space-y-4">
        <p className="rounded-lg bg-nq-okbg px-3.5 py-2.5 text-sm text-nq-ok" role="status">
          {saved}
        </p>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSaved(null);
              setTitle("");
              setBody("");
              setUntil("");
              setConfidential(false);
              setDue("");
            }}
          >
            Log something else
          </Button>
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    );
  }

  const titleLabel =
    choice === "task"
      ? "What does she have to do?"
      : choice === "email"
        ? mode === "send"
          ? "Subject"
          : "Subject of the email"
        : choice === "call" || choice === "meeting"
          ? "What was said or agreed?"
          : choice === "clarify"
            ? "What do you need to clarify with her?"
            : choice === "situation"
              ? "What is her situation?"
              : "What do you want to note?";

  return (
    <div className="space-y-4">
      <Field label="Educator" htmlFor="log-educator">
        <SearchSelect
          id="log-educator"
          options={(educators ?? (preset.educatorId ? [{ id: preset.educatorId, name: preset.educatorName ?? "Educator" }] : [])).map((e) => ({ value: e.id, label: e.name }))}
          value={educatorId}
          onChange={setEducatorId}
          loading={educators === null}
          disabled={pending}
          placeholder="Type part of her name"
          emptyText={educators?.length === 0 ? "No educators you work with" : "Nobody found"}
        />
      </Field>

      <div>
        <p className="mb-1.5 text-[13px] text-nq-ink2">What is it?</p>
        <div className="flex flex-wrap gap-1.5">
          {CHOICES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => {
                setChoice(c.value);
                setError(null);
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-[13px]",
                choice === c.value ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line2 bg-white text-nq-ink2 hover:bg-nq-hover",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-nq-ink3">
          {choice === "task"
            ? `It goes to ${first}'s To do. She marks it done herself.`
            : choice === "email"
              ? "Notes, calls and meetings are for coordinators only. An email is also seen by her."
              : "Only coordinators see this. The educator never does."}
        </p>
      </div>

      {choice === "email" && (
        <div className="flex gap-1 rounded-lg bg-nq-page p-1 text-[13px]">
          {(
            [
              ["send", "Send from NQSphere"],
              ["log", "I sent it from my own mail"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={cn("flex-1 rounded-md px-2 py-1.5", mode === value ? "bg-white text-nq-ink shadow-sm" : "text-nq-ink2")}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <Field label={titleLabel} htmlFor="log-title">
        <Input id="log-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} disabled={pending} />
      </Field>
      <Field
        label={choice === "email" && mode === "send" ? "Message" : "Details (optional)"}
        htmlFor="log-body"
        hint={choice === "task" ? "She will read it: write it as an instruction, not as a note about her." : undefined}
      >
        <textarea id="log-body" className={textareaClass} value={body} onChange={(e) => setBody(e.target.value)} rows={choice === "email" && mode === "send" ? 6 : 3} disabled={pending} />
      </Field>

      {(isContact || (choice === "email" && mode === "log")) && (
        <Field label="When" htmlFor="log-on">
          <Input id="log-on" type="date" value={on} max={today} onChange={(e) => setOn(e.target.value)} className="w-44" disabled={pending} />
        </Field>
      )}
      {choice === "situation" && (
        <Field label="Matters until (optional)" htmlFor="log-until" hint="After this day it stops being pinned at the top of her file, and you get a to do to confirm it is over and close it.">
          <Input id="log-until" type="date" value={until} onChange={(e) => setUntil(e.target.value)} className="w-44" disabled={pending} />
        </Field>
      )}
      {isNote && (
        <label className="flex items-start gap-2 text-[13px] text-nq-ink2">
          <input type="checkbox" className="mt-0.5" checked={confidential} onChange={(e) => setConfidential(e.target.checked)} disabled={pending} />
          <span>
            <b className="font-medium text-nq-ink">Confidential</b>: only the Service Admin and I can see it.
          </span>
        </label>
      )}
      {choice === "task" && (
        <>
          <Field label="Due date (optional)" htmlFor="log-due">
            <Input id="log-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} className="w-44" disabled={pending} />
          </Field>
          <div>
            <p className="mb-1.5 text-[13px] text-nq-ink2">Photo as evidence</p>
            <div className="flex gap-1 rounded-lg bg-nq-page p-1 text-[13px]">
              {(Object.keys(EVIDENCE) as Evidence[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setEvidence(value)}
                  className={cn("flex-1 rounded-md px-2 py-1.5", evidence === value ? "bg-white text-nq-ink shadow-sm" : "text-nq-ink2")}
                >
                  {EVIDENCE[value]}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-nq-ink3">
              {evidence === "required"
                ? `${first} can't mark it done until she adds at least one photo.`
                : evidence === "optional"
                  ? `${first} can add photos when she marks it done.`
                  : "She just marks it done."}
            </p>
          </div>
        </>
      )}
      {(isNote || isContact) && (
        <p className="rounded-lg bg-nq-warnbg px-3 py-2 text-xs text-nq-warn">
          Write facts, not opinions: a person may be able to ask to see what is written about them.
        </p>
      )}
      {choice === "email" && mode === "log" && <p className="text-xs text-nq-ink3">It only keeps a copy in her Contacts: nothing is sent.</p>}

      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="button" onClick={submit} disabled={pending}>
          {pending ? "Saving…" : choice === "task" ? "Send to her To do" : choice === "email" && mode === "send" ? "Send email" : "Save"}
        </Button>
      </div>
    </div>
  );
}
