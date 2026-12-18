import ExcelJS from "exceljs";
import { type NextRequest } from "next/server";
import { effectiveForm } from "@/lib/forms/read";
import { createClient } from "@/lib/supabase/server";
import { peopleManager } from "@/lib/people/access";
import { importColumns } from "@/lib/people/import-columns";
import { isTeamRole } from "@/lib/people/types";

// The empty Excel to add a team in bulk, for one role (Irene, 18/12/2026, docs/base-the-team.md). Its columns come from
// the professional details form of the service, so a question added or removed there changes it. A .xlsx and not a
// .csv: Excel would drop the leading zero of a CCS Person ID in a CSV.
const ROWS = 500;

export async function GET(request: NextRequest) {
  const roleCode = request.nextUrl.searchParams.get("role") ?? "";
  const manager = await peopleManager();
  if (!manager || manager.scope !== "team" || !manager.serviceId) return new Response("Not allowed", { status: 403 });
  const supabase = await createClient();
  const { data: role } = await supabase.from("roles").select("code, name, scope").eq("code", roleCode).eq("scope", "service").maybeSingle();
  if (!role || !isTeamRole(role)) return new Response("Unknown role", { status: 400 });

  const form = await effectiveForm("team_member", manager.serviceId);
  const columns = importColumns(roleCode, form.content);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("People");
  sheet.columns = columns.map((c) => ({ header: c.header, key: c.key, width: Math.max(16, Math.min(34, c.header.length + 6)) }));
  const head = sheet.getRow(1);
  head.font = { bold: true };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDEAE4" } };
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  columns.forEach((c, i) => {
    const col = sheet.getColumn(i + 1);
    if (c.text) col.numFmt = "@";
    if (c.date) col.numFmt = "dd/mm/yyyy";
    sheet.getCell(1, i + 1).note = `${c.required ? "Required. " : ""}${c.how}`;
    const list = c.options?.join(",");
    if (list && list.length < 250) {
      for (let r = 2; r <= ROWS + 1; r++) {
        sheet.getCell(r, i + 1).dataValidation = { type: "list", allowBlank: true, formulae: [`"${list.replace(/"/g, "")}"`] };
      }
    }
  });

  const how = workbook.addWorksheet("How to fill it");
  how.columns = [
    { header: "Column", key: "header", width: 32 },
    { header: "Required", key: "required", width: 11 },
    { header: "What to write", key: "how", width: 70 },
    { header: "Example", key: "example", width: 28 },
  ];
  how.getRow(1).font = { bold: true };
  for (const c of columns) how.addRow({ header: c.header, required: c.required ? "Yes" : "No", how: c.how, example: c.example });
  how.addRow({});
  how.addRow({ header: `Everyone in this file is added as: ${role.name}.` });
  how.addRow({ header: "Nothing is sent when you upload it. You send each invitation later, from their file or from The Team." });
  how.addRow({ header: "Delete nothing in the first row of the People sheet. Columns you don't need can be left empty." });

  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="the-team-${roleCode.toLowerCase()}-template.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
