"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Building2, Plus, RotateCcw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { createCourse, deleteCourse, setCourseArchived } from "@/lib/courses/manage-actions";
import type { ManageRow } from "@/lib/courses/manage-read";
import { priceText } from "@/lib/courses/price";
import type { Selling } from "@/lib/courses/store-read";
import { COURSE_SCOPES, type CourseScope } from "@/lib/courses/scope";
import { SellingWindow } from "./selling-window";

// The courses of a service (or of NQSphere), to make and change them (docs/base-cursos.md, point 9).

const COLUMNS: ListColumn[] = [
  { key: "title", label: "Course" },
  { key: "status", label: "Status" },
  { key: "version", label: "Version", type: "number" },
  { key: "lessons", label: "Lessons", type: "number" },
  { key: "updated", label: "Changed", type: "date" },
  { key: "buttons", label: "", align: "right" },
];

/** NQSphere's courses also say who has them. */
const SOLD_COLUMNS: ListColumn[] = [
  ...COLUMNS.slice(0, -1),
  { key: "price", label: "Price", type: "number" },
  { key: "offered", label: "Offered to" },
  { key: "services", label: "Services with it", type: "number" },
  ...COLUMNS.slice(-1),
];

const STATUS = {
  draft: { label: "Draft", tone: "neutral" },
  published: { label: "Published", tone: "ok" },
  changes: { label: "Changes not published", tone: "warn" },
} as const;

type Row = ManageRow & { day: string; dayText: string };

export function CourseList({ scope, courses, selling }: { scope: CourseScope; courses: Row[]; selling?: Selling | null }) {
  const router = useRouter();
  const href = COURSE_SCOPES[scope].manageHref;
  const { pending, error, setError, run } = useAction();
  const [archivedView, setArchivedView] = useState(false);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sharing, setSharing] = useState<string | null>(null);
  const archived = courses.filter((c) => c.archived);
  const shown = courses.filter((c) => c.archived === archivedView);
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  const create = () =>
    run(async () => {
      const result = await createCourse(scope, title);
      if (result.id) router.push(`${href}/${result.id}`);
      return result;
    });

  /** The columns of what is sold: the price, who it is offered to and who has it. */
  const sold = (c: Row): ListRow["cells"] => {
    const sale = selling?.courses[c.id];
    const states = Object.values(sale?.services ?? {}).map((s) => s.status);
    const offered = states.filter((s) => s === "offered").length;
    const to = sale?.inStore ? "Every service" : offered ? `${offered} ${offered === 1 ? "service" : "services"}` : "Nobody";
    return {
      price: { value: sale?.price ?? 0, show: priceText(sale?.price ?? 0), text: priceText(sale?.price ?? 0) },
      offered: { value: to, show: <span className={to === "Nobody" ? "text-nq-ink3" : ""}>{to}</span> },
      services: { value: states.filter((s) => s === "active").length },
    };
  };

  const rows: ListRow[] = shown.map((c) => ({
    id: c.id,
    onClick: c.archived ? undefined : () => router.push(`${href}/${c.id}`),
    cells: {
      title: { value: c.title },
      status: { value: STATUS[c.status].label, show: <Pill tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Pill> },
      version: { value: c.published || null, show: c.published ? `v${c.published}` : <span className="text-nq-ink3">—</span> },
      lessons: { value: c.lessons },
      updated: { value: c.day, show: c.dayText, text: c.dayText },
      ...(selling ? sold(c) : {}),
      buttons: {
        show: (
          <span className="inline-flex gap-2 whitespace-nowrap" onClick={stop}>
            {c.archived ? (
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setCourseArchived(c.id, false), setNotice)}>
                <RotateCcw strokeWidth={1.75} /> Restore
              </Button>
            ) : (
              <>
                {selling && c.published > 0 && (
                  <Button size="sm" onClick={() => setSharing(c.id)}>
                    <Building2 strokeWidth={1.75} /> Services
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => router.push(`${href}/${c.id}`)}>
                  Edit
                </Button>
                {c.published > 0 && (
                  <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setCourseArchived(c.id, true), setNotice)}>
                    <Archive strokeWidth={1.75} /> Archive
                  </Button>
                )}
              </>
            )}
            {c.published === 0 && (
              <Button
                size="sm"
                variant="outline"
                className="text-nq-bad"
                disabled={pending}
                onClick={() => {
                  setError(null);
                  setDeleting(c);
                }}
              >
                <Trash2 strokeWidth={1.75} /> Delete
              </Button>
            )}
          </span>
        ),
      },
    },
  }));

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={creating || deleting ? null : error} />
      <DataList
        id={`courses-${scope}`}
        columns={selling ? SOLD_COLUMNS : COLUMNS}
        rows={rows}
        noun={archivedView ? ["archived course", "archived courses"] : ["course", "courses"]}
        empty={archivedView ? "No archived courses." : "No courses yet. Create the first one."}
        actions={
          <>
            <span className="inline-flex overflow-hidden rounded-lg border border-nq-line2 bg-white text-[13px]">
              {[false, true].map((a) => (
                <button
                  key={String(a)}
                  type="button"
                  onClick={() => setArchivedView(a)}
                  className={cn("px-3 py-1.5", archivedView === a ? "bg-nq-ink text-white" : "text-nq-ink2 hover:bg-nq-hover")}
                >
                  {a ? `Archived (${archived.length})` : "Active"}
                </button>
              ))}
            </span>
            <Button
              size="sm"
              onClick={() => {
                setError(null);
                setTitle("");
                setCreating(true);
              }}
            >
              <Plus strokeWidth={1.75} /> New course
            </Button>
          </>
        }
      />

      {selling && (
        <SellingWindow course={courses.find((c) => c.id === sharing) ?? null} selling={selling} onClose={() => setSharing(null)} />
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="New course">
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
        >
          <Field label="Title" htmlFor="new-course">
            <Input id="new-course" autoFocus maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <FormError message={error} />
          <div className="flex justify-end">
            <Button type="submit" disabled={pending || !title.trim()}>
              {pending ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title={`Delete ${deleting?.title ?? ""}?`}>
        <div className="space-y-3.5">
          <p className="text-sm text-nq-ink2">It was never published. It is deleted for good.</p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              className="bg-nq-bad hover:bg-nq-bad/90"
              disabled={pending}
              onClick={() =>
                deleting &&
                run(
                  () => deleteCourse(deleting.id),
                  (message) => {
                    setDeleting(null);
                    setNotice(message);
                  },
                )
              }
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
