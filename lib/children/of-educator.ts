import "server-only";
import { careOf } from "@/lib/children/read";
import { openRows } from "@/lib/children/types";

/**
 * Of these children, the ones an educator cares for today or from a later day (Cared for by). For the menus opened from
 * the file of the educator (?educator=<id>): it only narrows what the person can already see.
 */
export async function childrenOfEducator(childIds: string[], educatorId: string, today: string): Promise<Set<string>> {
  const ids = [...new Set(childIds)];
  const care = await careOf(ids);
  return new Set(ids.filter((id) => openRows(care.get(id) ?? [], today).some((r) => r.educatorId === educatorId)));
}
