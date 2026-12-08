"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { money } from "@/lib/billing/money";
import { priceText } from "@/lib/courses/price";
import { buyCourse } from "@/lib/courses/store-actions";
import type { StoreItem } from "@/lib/courses/store-read";

// The course store of a service: the NQSphere courses, what is inside each one, and Buy (or Add, when it is free).
// Buying always reminds the price first (Irene, 08/12/2026).

export type StoreCard = StoreItem & {
  invoice: { id: string; number: string } | null;
};

const lessonsOf = (item: StoreItem) => item.outline.reduce((sum, c) => sum + c.lessons.length, 0);
const withGst = (item: StoreItem) => (item.price > 0 && item.gst > 0 ? `${money(item.price)} + GST` : priceText(item.price));

export function StoreCards({ items }: { items: StoreCard[] }) {
  const { pending, error, setError, run } = useAction();
  const [looking, setLooking] = useState<string | null>(null);
  const [buying, setBuying] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const shown = items.find((i) => i.id === looking) ?? null;
  const asked = items.find((i) => i.id === buying) ?? null;

  const take = (item: StoreCard) =>
    run(
      () => buyCourse(item.id, item.price + item.gst),
      (message) => {
        setBuying(null);
        setNotice(message);
      },
    );

  const button = (item: StoreCard) =>
    item.has ? (
      <span className="flex flex-wrap items-center gap-2 text-[13px] text-nq-ink2">
        <Pill tone="ok">{item.price > 0 ? "Bought" : "Added"}</Pill>
        {item.boughtOn}
      </span>
    ) : (
      <Button
        size="sm"
        disabled={pending || !item.canBuy}
        onClick={() => {
          setLooking(null);
          setError(null);
          // A free one is added at once; one with a price is confirmed first.
          if (item.price > 0) setBuying(item.id);
          else take(item);
        }}
      >
        {item.price > 0 ? "Buy" : "Add"}
      </Button>
    );

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={asked ? null : error} />
      <div className="grid max-w-[1088px] grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-[18px]">
        {items.map((item) => (
          <article key={item.id} className="flex flex-col overflow-hidden rounded-[14px] border border-nq-line bg-white">
            <div className="relative flex aspect-video items-center justify-center bg-nq-ink text-white">
              {item.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket
                <img src={item.coverUrl} alt="" className="absolute inset-0 size-full object-cover" />
              ) : (
                <BookOpen className="size-12" strokeWidth={1.25} />
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 px-4 py-3.5">
              <h2 className="text-[15px] font-medium">{item.title}</h2>
              {item.summary && <p className="text-[13px] text-nq-ink2">{item.summary}</p>}
              <div className="flex flex-wrap gap-1.5">
                <Pill>{lessonsOf(item) === 1 ? "1 lesson" : `${lessonsOf(item)} lessons`}</Pill>
                <Pill tone={!item.has && item.price > 0 ? "accent" : "neutral"}>{withGst(item)}</Pill>
              </div>
              {!item.has && !item.canBuy && <p className="text-xs text-nq-warn">Not for sale yet: contact NQSphere.</p>}
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                {button(item)}
                <Button size="sm" variant="outline" onClick={() => setLooking(item.id)}>
                  What&apos;s inside
                </Button>
                {item.invoice && (
                  <Link href={`/invoices/${item.invoice.id}`} className="text-[13px] text-nq-acc hover:underline">
                    Invoice {item.invoice.number}
                  </Link>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      <Modal open={shown !== null} onClose={() => setLooking(null)} title={shown?.title ?? ""}>
        {shown && (
          <div className="space-y-3.5">
            <div className="max-h-[55vh] space-y-3 overflow-y-auto">
              {shown.outline.map((chapter, i) => (
                <div key={i}>
                  {chapter.title && <p className="text-sm font-medium">{chapter.title}</p>}
                  <ul className="ml-4 list-disc text-[13px] text-nq-ink2">
                    {chapter.lessons.map((lesson, j) => (
                      <li key={j}>{lesson || "Lesson"}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{withGst(shown)}</span>
              {button(shown)}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={asked !== null} onClose={() => setBuying(null)} title="Buy this course?">
        {asked && (
          <div className="space-y-3.5 text-sm">
            <p className="font-medium">{asked.title}</p>
            <dl className="grid grid-cols-2 gap-y-1 rounded-lg border border-nq-line px-3 py-2.5">
              <dt className="text-nq-ink2">Price</dt>
              <dd className="text-right">{money(asked.price)}</dd>
              <dt className="text-nq-ink2">GST</dt>
              <dd className="text-right">{money(asked.gst)}</dd>
              <dt className="border-t border-nq-line2 pt-1 font-medium">Total</dt>
              <dd className="border-t border-nq-line2 pt-1 text-right font-medium">{money(asked.price + asked.gst)}</dd>
            </dl>
            <p className="text-[13px] text-nq-ink2">
              This is a purchase for your service. The invoice is made now and your team has the course at once.
            </p>
            <FormError message={error} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setBuying(null)}>
                Cancel
              </Button>
              <Button disabled={pending} onClick={() => take(asked)}>
                {pending ? "Buying..." : `Buy for ${money(asked.price + asked.gst)}`}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
