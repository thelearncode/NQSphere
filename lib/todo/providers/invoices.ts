import "server-only";
import { money } from "@/lib/billing/money";
import { formatDate } from "@/lib/date-format";
import type { TodoProvider } from "@/lib/todo/provider";

// To do of NQSphere: what a service bought and is not marked as paid (docs/base-cursos.md, "Comprar un curso").

type Row = { id: string; number: string; total: number; due_date: string; customer: { name?: string } };

export const invoicesTodo: TodoProvider = {
  key: "invoices",
  entryKey: "platform-invoices",
  async load({ supabase, user, today, timeZone }) {
    const { data, error } = await supabase
      .from("invoices")
      .select("id, number, total, due_date, customer")
      .eq("status", "issued")
      .order("due_date");
    // Before the SQL of the invoices there is nothing to say.
    if (error) return [];
    return ((data ?? []) as Row[]).map((r) => ({
      id: `invoices:${r.id}`,
      urgency: r.due_date < today ? ("red" as const) : ("orange" as const),
      title: `${r.customer.name || "A service"} bought a course`,
      detail: `${r.number} · ${money(Number(r.total))} · pay by ${formatDate(r.due_date, user.profile.dateFormat, timeZone)}`,
      action: "Open",
      href: "/platform/invoices",
      due: r.due_date,
    }));
  },
};
