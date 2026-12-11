"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { printMenu } from "@/components/weekly-menu/print-menu";
import type { MenuPublished } from "@/lib/weekly-menu/model";

/** Print / Download PDF of a published menu (components/weekly-menu/print-menu.ts). */
export function PrintMenuButton(props: {
  menu: MenuPublished;
  weekStart: string;
  serviceName: string;
  educatorName: string;
  publishedOn: string;
}) {
  return (
    <Button type="button" variant="outline" onClick={() => printMenu(props)}>
      <Printer strokeWidth={1.75} /> Print / Download PDF
    </Button>
  );
}
