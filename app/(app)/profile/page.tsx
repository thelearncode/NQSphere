import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { getCurrentUser, initialsOf } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { PageLoading, PageTitle, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { readRecord } from "@/lib/forms/records";
import { NOT_IN_TEAM_ROLES } from "@/lib/people/types";
import { FormSheet } from "@/components/forms/form-sheet";
import { sheetProps } from "@/components/forms/record-sheet";
import { AiCreditSection } from "@/components/ai-credit/ai-credit-section";
import { readAiCredit } from "@/lib/ai-credit/read";
import { ChangeEmail } from "@/components/people/change-email";
import { MyEmails } from "@/components/educator-log/my-emails";
import { ProfileForm } from "./profile-form";

// My profile (from the photo at the top right): the same page for every role. What a person can change about themself;
// their service and roles are only shown (they are changed by an admin). A person of the team also sees and fills in
// their professional details here, the same sheet as in The Team (Irene, 04/12/2026, docs/base-the-team.md, answers 8
// and 9: "la rellena el Service Admin o la propia persona").
async function ProfilePage() {
  const me = await getCurrentUser();
  if (!me) redirect("/auth/login");
  if (!me.profile) {
    return (
      <>
        <PageTitle title="My profile" />
        <Panel className="max-w-xl text-sm text-nq-ink2">Your account is not set up in NQSphere yet.</Panel>
      </>
    );
  }

  const supabase = await createClient();
  const [{ data, error }, myRoles] = await Promise.all([
    supabase.from("app_users").select("phone, date_format").eq("id", me.id).single(),
    supabase.from("user_roles").select("role_code").eq("user_id", me.id),
  ]);
  if (error) throw new Error(`Could not read your profile: ${error.message}`);
  // Only people of the team (not a parent): the professional details are of The Team.
  const inTeam = Boolean(me.service) && (myRoles.data ?? []).some((r) => !NOT_IN_TEAM_ROLES.includes(r.role_code));
  const professional = inTeam ? await readRecord("team_member", me.id, me) : null;
  // Everybody has AI credit (Irene, 09/12/2026, docs/base-ai-credit.md).
  const aiCredit = await readAiCredit(me.id, me);

  return (
    <>
      <PageTitle title="My profile" />
      <div className="grid max-w-4xl gap-6 lg:grid-cols-[2fr_1fr]">
        <div>
          <ProfileForm
            initial={{ fullName: me.profile.fullName, phone: data.phone ?? "", dateFormat: data.date_format }}
          />
          <SectionLabel label="Password" className="mt-7" />
          <Panel className="flex items-center gap-3">
            <KeyRound className="size-5 text-nq-ink3" strokeWidth={1.75} />
            <p className="flex-1 text-sm text-nq-ink2">Change the password you use to log in.</p>
            <Link href="/auth/update-password" className="text-sm text-nq-acc hover:underline">
              Change password
            </Link>
          </Panel>
        </div>

        <div>
          <Panel className="flex flex-col items-center gap-2 py-6 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-nq-accbg text-xl font-medium text-nq-acc">
              {initialsOf(me.profile.fullName)}
            </span>
            <p className="mt-1 font-medium">{me.profile.fullName}</p>
            <p className="text-xs text-nq-ink3">{me.email}</p>
          </Panel>
          <SectionLabel label="Your access" className="mt-5" />
          <Panel className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-nq-ink3">Service</p>
              <p>{me.service?.name ?? "Platform"}</p>
            </div>
            <div>
              <p className="mb-1 text-xs text-nq-ink3">Roles</p>
              <div className="flex flex-wrap gap-1">
                {me.roles.length > 0 ? me.roles.map((r) => <Pill key={r}>{r}</Pill>) : <span className="text-nq-ink3">None</span>}
              </div>
            </div>
            <p className="text-xs text-nq-ink3">
              To change your service or roles, ask your admin. <ChangeEmail target={{ userId: me.id }} current={me.email ?? ""} entered self />
            </p>
          </Panel>
        </div>
      </div>
      {/* What coordinators emailed her from the app (docs/base-notas-educadora.md). */}
      <MyEmails me={me} />
      <div className="max-w-4xl">
        <SectionLabel label="AI credit" className="mt-7" />
        <AiCreditSection credit={aiCredit} />
      </div>
      {professional && (
        <div className="max-w-4xl">
          <SectionLabel label="Professional details" className="mt-7" />
          <FormSheet {...sheetProps("team_member", me.id, professional, me, ["Team member", me.profile.fullName])} />
        </div>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProfilePage />
    </Suspense>
  );
}
