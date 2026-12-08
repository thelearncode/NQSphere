"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { printDocument } from "@/components/forms/print-document";
import { printHtml, type PrintInput } from "@/lib/forms/print-html";

/** "Print" of the whole plan: one document with a sheet for each step that has something (lib/growth/print.ts). */
export function PrintPlanButton({ sheets }: { sheets: PrintInput[] }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => printDocument(printHtml(sheets, "Professional Growth Plan"))}>
      <Printer className="size-4" strokeWidth={1.75} /> Print / Download PDF
    </Button>
  );
}
