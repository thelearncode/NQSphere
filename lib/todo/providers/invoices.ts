import "server-only";
import { money } from "@/lib/billing/money";
import { addDays } from "@/lib/calendar/days";
import type { TodoProvider } from "@/lib/todo/provider";

// To do of NQSphere: what is to be invoiced and is not marked as done (docs/base-facturacion.md). Red after a week.

type Row = {
  id: string;
  number: string;
  total: number;
  issue_date: string;
  description: string;
  customer: { name?: string };
  invoiced_on?: string | null;
};

export const invoicesTodo: TodoProvider = {
  key: "invoices",
  entryKey: "platform-invoices",
  async load({ supabase, today }) {
    const { data, error } = await supabase.from("invoices").select("*").eq("status", "issued").order("issue_date");
    // Before the SQL of the invoices there is nothing to say.
    if (error) return [];
    return ((data ?? []) as Row[])
      .filter((r) => !r.invoiced_on)
      .map((r) => {
        const due = addDays(r.issue_date, 7);
        return {
          id: `invoices:${r.id}`,
          urgency: due < today ? ("red" as const) : ("orange" as const),
          title: `Invoice to make: ${r.customer.name || "a service"}`,
          detail: `${r.description} · ${money(Number(r.total))}`,
          action: "Open",
          href: "/platform/invoices",
          due,
        };
      });
  },
};
