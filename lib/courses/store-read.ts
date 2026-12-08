import "server-only";
import { readBillingSettings } from "@/lib/billing/read";
import { canInvoice } from "@/lib/billing/types";
import { getCurrentUser, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { signPaths } from "@/lib/files/sign";
import { createClient } from "@/lib/supabase/server";
import { courseFolder } from "./scope";

// The course store (docs/base-cursos.md, "La tienda"). NQSphere offers; only the admin of a service sees the offer and
// buys (Irene, 08/12/2026). Of a course they do not have they see the card and the names of its lessons, never its
// content (public.course_store gives only that).

/** A date as the person logged in likes to see it. */
async function writer() {
  const me = await getCurrentUser();
  return (day: string) => formatDate(day, me?.profile?.dateFormat ?? "dd/mm/yyyy", timeZoneOf(me));
}

export type StoreItem = {
  id: string;
  title: string;
  summary: string;
  coverUrl: string | null;
  outline: { title: string; lessons: string[] }[];
  /** Without GST. Of a course already bought, what was paid. */
  price: number;
  gst: number;
  /** The service has it. */
  has: boolean;
  /** When, already written for the person. */
  boughtOn: string | null;
  /** false: it has a price and NQSphere cannot make invoices yet. */
  canBuy: boolean;
};

type Row = {
  id: string;
  title: string | null;
  summary: string | null;
  cover: string | null;
  outline: { title: string; lessons: string[] }[] | null;
  price: number;
  status: "offered" | "active" | "ended" | null;
  gst: number;
  can_buy: boolean;
  bought_on: string | null;
};

/** null: the SQL of the store has not been run yet. */
export async function readStore(): Promise<StoreItem[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("course_store");
  if (error) {
    console.error("Could not read the store:", error.message);
    return null;
  }
  const write = await writer();
  const items = await Promise.all(
    ((data ?? []) as Row[]).map(async (row) => {
      const folder = courseFolder(null, row.id);
      const cover = row.cover?.startsWith(folder) ? row.cover : null;
      const urls = await signPaths(folder, cover ? [cover] : []);
      return {
        id: row.id,
        title: row.title || "Untitled course",
        summary: row.summary ?? "",
        coverUrl: cover ? (urls[cover] ?? null) : null,
        outline: row.outline ?? [],
        price: Number(row.price) || 0,
        gst: Number(row.gst) || 0,
        has: row.status === "active",
        boughtOn: row.bought_on ? write(row.bought_on) : null,
        canBuy: row.can_buy !== false,
      };
    }),
  );
  return items.sort((a, b) => a.title.localeCompare(b.title));
}

/** How many courses of the store the service does not have yet: the ball on the Course store button. */
export async function countToDiscover(): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("course_store");
  if (error) return 0;
  return ((data ?? []) as Row[]).filter((row) => row.status !== "active").length;
}

export type SaleService = {
  status: "offered" | "active" | "ended";
  /** When it bought or added it, already written. */
  since: string | null;
  price: number;
  invoice: { id: string; number: string } | null;
};
export type Sale = {
  /** Offered to every service. */
  inStore: boolean;
  price: number;
  /** The services it was offered to one by one, and the ones that have it or had it. */
  services: Record<string, SaleService>;
};
export type Selling = {
  courses: Record<string, Sale>;
  services: { id: string; name: string }[];
  /** false: nothing with a price can be bought until Platform -> Invoices has the details. */
  canInvoice: boolean;
};

/** For NQSphere: what it offers, to whom, and who bought. null: the SQL has not been run yet. */
export async function readSelling(): Promise<Selling | null> {
  const supabase = await createClient();
  const [courses, access, services, invoices, settings, write] = await Promise.all([
    supabase.from("courses").select("id, in_store, price").is("service_id", null),
    supabase.from("course_access").select("course_id, service_id, status, price, decided_at"),
    supabase.from("services").select("id, name").order("name"),
    supabase.from("invoices").select("id, number, course_id, service_id").neq("status", "void"),
    readBillingSettings(),
    writer(),
  ]);
  const error = courses.error ?? access.error ?? services.error;
  if (error) {
    console.error("Could not read the store:", error.message);
    return null;
  }
  const rows = (courses.data ?? []) as { id: string; in_store: boolean; price: number }[];
  const result: Selling = {
    courses: Object.fromEntries(rows.map((c) => [c.id, { inStore: c.in_store, price: Number(c.price) || 0, services: {} }])),
    services: (services.data ?? []) as { id: string; name: string }[],
    canInvoice: settings ? canInvoice(settings) : true,
  };
  const made = (invoices.data ?? []) as { id: string; number: string; course_id: string | null; service_id: string | null }[];
  type Access = { course_id: string; service_id: string; status: SaleService["status"]; price: number; decided_at: string | null };
  for (const a of (access.data ?? []) as Access[]) {
    const course = result.courses[a.course_id];
    if (!course) continue;
    const invoice = made.find((i) => i.course_id === a.course_id && i.service_id === a.service_id);
    course.services[a.service_id] = {
      status: a.status,
      since: a.decided_at ? write(a.decided_at) : null,
      price: Number(a.price) || 0,
      invoice: invoice ? { id: invoice.id, number: invoice.number } : null,
    };
  }
  return result;
}
