import { Pill } from "@/components/app-shell/page-parts";
import type { AppLogin } from "@/lib/children/read";

/** Whether an adult is in the app: In the app, Invited, Not invited or No email. */
export function AppPill({ login, email }: { login: AppLogin; email: string | null }) {
  if (login.state === "in") return <Pill tone="ok">In the app</Pill>;
  if (login.state === "invited") return <Pill tone="warn">Invited</Pill>;
  if (!email) return <Pill tone="bad">No email</Pill>;
  return <Pill>Not invited</Pill>;
}
