import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { describeLog, type ChildLogRow } from "@/lib/children/history";
import { DataList } from "@/components/list/data-list";

/**
 * The history of a child (Irene, 19/12/2026: "quién lo creó, por ejemplo, y cuándo"): who did what and when, the newest
 * first, in the common list (sort, filter and search by column). The database writes it (public.record_log); a child
 * added before the history existed shows one line, "Child added", with the date it was added and nobody's name.
 */
export function ChildHistory({
  history,
  createdAt,
  dateFormat,
  timeZone,
}: {
  history: ChildLogRow[];
  createdAt: string;
  dateFormat: DateFormat;
  timeZone: string;
}) {
  const f = (d: string) => formatDate(d, dateFormat, timeZone);
  const rows = history.some((r) => r.table === "children" && r.operation === "INSERT")
    ? history
    : [...history, { id: 0, at: createdAt, byName: null, table: "children", operation: "INSERT" as const, label: null, oldRow: null, newRow: null }];

  return (
    <DataList
      id="child-history"
      noun={["change", "changes"]}
      empty="No changes yet."
      columns={[
        { key: "when", label: "When", type: "date", className: "w-48" },
        { key: "what", label: "What" },
        { key: "by", label: "By" },
      ]}
      rows={rows.map((r) => {
        const at = formatDateTime(r.at, dateFormat, timeZone);
        const by = r.byName ?? (r.id === 0 ? "—" : "System");
        return {
          id: String(r.id || "created"),
          cells: {
            when: { value: r.at, text: at, also: at, show: <span className="whitespace-nowrap text-nq-ink3">{at}</span> },
            what: { value: describeLog(r, f) },
            by: { value: by, show: <span className="text-nq-ink2">{by}</span> },
          },
        };
      })}
    />
  );
}
