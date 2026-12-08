"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { money } from "@/lib/billing/money";
import { decideCourse, setCourseSale } from "@/lib/courses/store-actions";
import type { Sale, Selling } from "@/lib/courses/store-read";

// NQSphere: the price of one of its courses, which services find it in their store, and which have bought it. Offering
// never gives the course: the service buys it (Irene, 08/12/2026).

const COLUMNS: ListColumn[] = [
  { key: "service", label: "Service" },
  { key: "status", label: "Course" },
  { key: "buttons", label: "", align: "right" },
];

const STATUS = {
  bought: { label: "Bought", tone: "ok" },
  added: { label: "Added (free)", tone: "ok" },
  offered: { label: "In their store", tone: "accent" },
  ended: { label: "Removed", tone: "neutral" },
  none: { label: "Not offered", tone: "neutral" },
} as const;

export function SellingWindow({
  course,
  selling,
  onClose,
}: {
  course: { id: string; title: string } | null;
  selling: Selling;
  onClose: () => void;
}) {
  return (
    <Modal open={course !== null} onClose={onClose} title={course ? `Services: ${course.title}` : ""} wide>
      {course && (
        <Body
          key={course.id}
          courseId={course.id}
          sale={selling.courses[course.id]}
          services={selling.services}
          canInvoice={selling.canInvoice}
        />
      )}
    </Modal>
  );
}

function Body({
  courseId,
  sale,
  services,
  canInvoice,
}: {
  courseId: string;
  sale: Sale | undefined;
  services: Selling["services"];
  canInvoice: boolean;
}) {
  const { pending, error, run } = useAction();
  const [notice, setNotice] = useState<string | null>(null);
  const [inStore, setInStore] = useState(sale?.inStore ?? false);
  const [price, setPrice] = useState(String(sale?.price ?? 0));
  const changed = inStore !== (sale?.inStore ?? false) || Number(price) !== (sale?.price ?? 0);
  const everyone = sale?.inStore ?? false;

  const rows: ListRow[] = services.map((s) => {
    const info = sale?.services[s.id];
    const status =
      info?.status === "active"
        ? info.price > 0
          ? "bought"
          : "added"
        : everyone || info?.status === "offered"
          ? "offered"
          : info?.status === "ended"
            ? "ended"
            : "none";
    const detail =
      status === "bought" ? [info?.since, money(info!.price)].filter(Boolean).join(" · ") : status === "added" ? info?.since : null;
    const act = (what: "offer" | "withdraw" | "remove", label: string, outline: boolean) => (
      <Button
        size="sm"
        variant={outline ? "outline" : "default"}
        disabled={pending}
        onClick={() => run(() => decideCourse(courseId, s.id, what), setNotice)}
      >
        {label}
      </Button>
    );
    return {
      id: s.id,
      cells: {
        service: { value: s.name },
        status: {
          value: STATUS[status].label,
          show: (
            <span className="inline-flex items-center gap-2">
              <Pill tone={STATUS[status].tone}>{STATUS[status].label}</Pill>
              {detail && <span className="text-[13px] text-nq-ink2">{detail}</span>}
            </span>
          ),
        },
        buttons: {
          show: info?.invoice ? (
            <Link href={`/invoices/${info.invoice.id}`} className="text-[13px] text-nq-acc hover:underline">
              Invoice {info.invoice.number}
            </Link>
          ) : status === "added" || status === "bought" ? (
            act("remove", "Remove", true)
          ) : status === "offered" ? (
            // Offered to everyone: there is nothing to take out for one.
            !everyone && act("withdraw", "Withdraw", true)
          ) : (
            act("offer", "Offer", false)
          ),
        },
      },
    };
  });

  return (
    <div className="max-h-[75vh] space-y-4 overflow-y-auto">
      <Notice message={notice} onClose={() => setNotice(null)} />
      <form
        className="flex flex-wrap items-center gap-3 rounded-lg border border-nq-line px-3 py-2.5 text-[13px]"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => setCourseSale(courseId, inStore, Number(price)), setNotice);
        }}
      >
        <label className="flex items-center gap-2">
          Price (AUD, without GST)
          <Input type="number" min={0} step="0.01" className="w-28" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={inStore} onChange={(e) => setInStore(e.target.checked)} />
          Offer it to every service
        </label>
        <Button type="submit" size="sm" disabled={pending || !changed}>
          Save
        </Button>
        <span className="text-xs text-nq-ink3">
          Offering only puts it in their course store. Their admin buys it, and then the team has it.
        </span>
      </form>
      {!canInvoice && (sale?.price ?? 0) > 0 && (
        <p className="text-[13px] text-nq-warn">
          Nobody can buy it yet:{" "}
          <Link href="/platform/invoices" className="underline">
            fill in Invoice details
          </Link>
          .
        </p>
      )}
      <FormError message={error} />
      <DataList id="course-services" columns={COLUMNS} rows={rows} noun={["service", "services"]} empty="No services yet." />
    </div>
  );
}
