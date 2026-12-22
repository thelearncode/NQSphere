import type { MenuIconName } from "@/components/app-shell/icons";

// The colour of each area of the menu (Irene, 21/12/2026: header B and menu A, docs/base-diseno.md "Color por área").
// The areas are the BLOCKS of the menu (lib/menu/definition.ts, same keys). Here only the icon of each one: its colour
// lives in app/globals.css (the rules with data-area).
// Not here: Home, Calendar, Approvals, Reports, Analytics and the communication bar: they keep the blue accent.
export const AREA_ICONS: Record<string, MenuIconName> = {
  platform: "building",
  "child-learning": "school",
  care: "heart-handshake",
  safety: "shield-check",
  "knowledge-base": "library",
  "master-data": "database",
  governance: "scale",
  quality: "star",
  reconciliation: "handshake",
  people: "users",
};
