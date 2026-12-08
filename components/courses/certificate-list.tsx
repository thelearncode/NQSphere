"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";

const COLUMNS: ListColumn[] = [
  { key: "course", label: "Course" },
  { key: "completed", label: "Completed", type: "date" },
  { key: "until", label: "Valid until", type: "date" },
  { key: "buttons", label: "", align: "right" },
];

export type CertificateRow = {
  id: string;
  title: string;
  completedOn: string;
  completed: string;
  validUntil: string | null;
  until: string | null;
};

/** Every course the person has completed, also the ones no longer offered. */
export function CertificateList({ certificates }: { certificates: CertificateRow[] }) {
  const router = useRouter();
  const rows: ListRow[] = certificates.map((c) => {
    const open = () => router.push(`/people/courses/certificate/${c.id}`);
    return {
      id: c.id,
      onClick: open,
      cells: {
        course: { value: c.title },
        completed: { value: c.completedOn, show: c.completed, text: c.completed },
        until: { value: c.validUntil, show: c.until ?? <span className="text-nq-ink3">—</span>, text: c.until ?? "" },
        buttons: {
          show: (
            <Button size="sm" variant="outline" onClick={open}>
              Certificate
            </Button>
          ),
        },
      },
    };
  });
  return <DataList id="my-certificates" columns={COLUMNS} rows={rows} noun={["certificate", "certificates"]} empty="Nothing completed yet." />;
}
