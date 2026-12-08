import { Mail, MessagesSquare, Phone, Smartphone, Users, type LucideIcon } from "lucide-react";
import type { How } from "@/lib/meetings/types";

// One icon for each way a decision is made. Not inside a "use client" file: the page of a decision (server) reads it too.
export const HOW_ICONS: Record<How, LucideIcon> = {
  meeting: Users,
  email: Mail,
  phone: Phone,
  person: MessagesSquare,
  message: Smartphone,
};
