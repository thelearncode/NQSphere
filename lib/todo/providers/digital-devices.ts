import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth } from "@/lib/auth/current-user";
import type { TodoProvider } from "@/lib/todo/provider";

// To do of Digital Devices (docs/base-digital-devices.md, point 6). What waits for a decision is already the summary
// row of Approvals (lib/todo/providers/approvals.ts), so it is not repeated here.

const DAY = 24 * 60 * 60 * 1000;
/** How long a lost or stolen device stays in the To do of her coordinators and the Service Admin (Opción, Claude). */
const LOST_DAYS = 14;

type Device = { id: string; answers: { name?: unknown } | null; decision_comment: string | null; approval_status: string };

const nameOf = (answers: { name?: unknown } | null) =>
  typeof answers?.name === "string" && answers.name.trim() ? answers.name.trim() : "A device";

/**
 * Her own devices that came back: "Changes requested" or "Rejected", still active. One row each, with Fix: it opens
 * the device, and saving sends it again. What waits is not shown: she has nothing to do.
 */
export const myDevicesTodo: TodoProvider = {
  key: "my-devices",
  entryKey: "digital-devices",
  forPerson: { how: "as-her", href: (item, p) => item.href.replace("/master-data/digital-devices", `/master-data/the-team/${p.id}/digital-devices`) },
  async load({ supabase, user }) {
    const { data, error } = await supabase
      .from("digital_devices")
      .select("id, answers, decision_comment, approval_status")
      .eq("person_id", user.id)
      .is("archived_at", null)
      .in("approval_status", ["changes_requested", "rejected"]);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Device[]).map((d) => ({
      id: `my-devices:${d.id}`,
      urgency: "orange" as const,
      title: d.approval_status === "rejected" ? "Device not approved" : "Device: changes requested",
      detail: [nameOf(d.answers), d.decision_comment].filter(Boolean).join(" · "),
      action: "Fix",
      href: `/master-data/digital-devices?open=${d.id}`,
    }));
  },
};

type Lost = { id: string; person_id: string; answers: { name?: unknown } | null; archived_at: string; app_users: { full_name: string } | null };

/**
 * A device archived as "Lost or stolen" in the last days: red, for her coordinators and who manages the team (the
 * service must act at once: photos of the children may be on it). docs/base-digital-devices.md, point 10.
 */
export const lostDevicesTodo: TodoProvider = {
  key: "lost-devices",
  entryKey: "the-team",
  async load({ supabase, user }) {
    const since = new Date(Date.now() - LOST_DAYS * DAY).toISOString();
    const manager = hasAuth(user, AUTH.MASTER_DATA_THE_TEAM_MANAGE);
    const [devices, links] = await Promise.all([
      supabase
        .from("digital_devices")
        .select("id, person_id, answers, archived_at, app_users!digital_devices_person_id_fkey(full_name)")
        .eq("archived_reason", "lost_or_stolen")
        .gte("archived_at", since)
        .neq("person_id", user.id),
      manager
        ? null
        : supabase.from("team_links").select("educator_id").eq("kind", "coordinator").eq("member_id", user.id),
    ]);
    if (devices.error) throw new Error(devices.error.message);
    if (links?.error) throw new Error(links.error.message);
    // Not who manages the team: only the people she coordinates (her assistant and her reliefs see nothing).
    const mine = links ? new Set((links.data ?? []).map((l) => l.educator_id as string)) : null;
    return ((devices.data ?? []) as unknown as Lost[])
      .filter((d) => !mine || mine.has(d.person_id))
      .map((d) => ({
        id: `lost-devices:${d.id}`,
        urgency: "red" as const,
        title: "Device lost or stolen",
        detail: `${nameOf(d.answers)} · ${d.app_users?.full_name ?? ""}`,
        action: "Open",
        href: `/master-data/the-team/${d.person_id}/digital-devices?open=${d.id}`,
        due: d.archived_at.slice(0, 10),
      }));
  },
};
