import {
  Apple,
  Baby,
  Bandage,
  Bath,
  BookOpen,
  CupSoda,
  DoorOpen,
  Droplet,
  DropletOff,
  Droplets,
  Footprints,
  Frown,
  GlassWater,
  Hand,
  Meh,
  Milk,
  Moon,
  Music,
  NotebookPen,
  Palette,
  Puzzle,
  RefreshCw,
  Shirt,
  Smile,
  Sun,
  Thermometer,
  Toilet,
  TreePine,
  Triangle,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ROUTINE_COLOURS, type RoutineColour } from "@/lib/daily-routine/look";

// The icons of Daily Routine (lib/daily-routine/look.ts, ROUTINE_ICONS): one key, one lucide icon. The pies are the
// amounts of a meal (None, Little, Normal, Lots), drawn here.

const ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  droplet: Droplet,
  "droplet-off": DropletOff,
  droplets: Droplets,
  triangle: Triangle,
  toilet: Toilet,
  cup: CupSoda,
  glass: GlassWater,
  milk: Milk,
  bottle: Baby,
  moon: Moon,
  hand: Hand,
  smile: Smile,
  meh: Meh,
  frown: Frown,
  shirt: Shirt,
  bath: Bath,
  thermometer: Thermometer,
  sun: Sun,
  refresh: RefreshCw,
  notes: NotebookPen,
  door: DoorOpen,
  book: BookOpen,
  tree: TreePine,
  music: Music,
  palette: Palette,
  bandage: Bandage,
  apple: Apple,
  footprints: Footprints,
  puzzle: Puzzle,
};

export function RoutineIcon({ name, className }: { name: string | undefined; className?: string }) {
  if (!name) return null;
  if (name.startsWith("pie-")) {
    const p = Number(name.slice(4)) || 0;
    return (
      <span
        aria-hidden
        className={cn("inline-block size-4 shrink-0 rounded-full border-[1.5px] border-current", className)}
        style={{ background: `conic-gradient(currentColor ${p}%, transparent 0)` }}
      />
    );
  }
  const Icon = ICONS[name];
  return Icon ? <Icon aria-hidden className={cn("size-4 shrink-0", className)} strokeWidth={1.75} /> : null;
}

/** The two tones of a colour key (a key that is not known: stone). */
export const tones = (colour: string | undefined) =>
  colour && colour in ROUTINE_COLOURS ? ROUTINE_COLOURS[colour as RoutineColour] : ROUTINE_COLOURS.stone;
