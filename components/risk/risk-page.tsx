import { PageTitle, Panel } from "@/components/app-shell/page-parts";
import { RiskBoard, type RaCard } from "@/components/risk/risk-board";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { isExcursion, stateOf } from "@/lib/risk/model";
import { RA_NOT_SET_UP, readCoordinated, readRiskList, startPeople, type RaSummary } from "@/lib/risk/read";
import { raType, type SignRole } from "@/lib/risk/types";
import { todayIn } from "@/lib/time-zones";

// Safety -> Risk Assessments (docs/base-risk-assessments.md; Irene, 23/12/2026): one screen for every role. The educator
// sees hers as cards, sorted by colour; who coordinates sees the common list.

const TITLE = "Risk Assessments";

export type RiskSearch = { view?: string; tab?: string };

export async function RiskPage({ searchParams }: { searchParams: Promise<RiskSearch> }) {
  const me = await requireAuth(AUTH.SAFETY_RISK_ASSESSMENTS);
  const params = await searchParams;
  const rows = await readRiskList();
  if (rows === null) {
    return (
      <>
        <PageTitle title={TITLE} />
        <Panel>
          <p className="text-[13px] text-nq-ink2">{RA_NOT_SET_UP}</p>
        </Panel>
      </>
    );
  }
  const coordinated = await readCoordinated(me);
  const coordinates = new Set(coordinated.map((c) => c.value));
  const people = startPeople(me, coordinated);
  const today = todayIn(timeZoneOf(me));
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const day = (d: string | null) => (d ? formatDate(d, dateFormat, timeZoneOf(me)) : "");
  const cardsView = me.roleCodes.includes("EDUCATOR") && coordinated.length === 0 && !me.roleCodes.some((r) => r === "COORDINATOR" || r === "SERVICE_ADMIN");

  const card = (row: RaSummary): RaCard => {
    const type = raType(row.typeKey);
    const excursion = isExcursion(row.typeKey);
    const own = row.educatorId === me.id;
    const mine: SignRole | null = own ? (me.roleCodes.includes("EDUCATOR") ? "educator" : null) : coordinates.has(row.educatorId) ? "coordinator" : null;
    const signAs = row.status === "draft" && mine && !row.signed.includes(mine) ? mine : null;
    const state = stateOf({ status: row.status, type: row.typeKey, expiresOn: row.expiresOn, signed: row.signed }, today, signAs);
    const canChange = own || coordinates.has(row.educatorId);
    const oneDate = type?.reviewMonths === 0;
    const validUntil =
      row.status === "draft" ? (oneDate && row.date ? `Excursion ${day(row.date)}` : "Not active yet") : oneDate ? `Excursion ${day(row.expiresOn)}` : day(row.expiresOn);
    const signature = (role: SignRole, label: string) => `${label} ${row.signed.includes(role) ? "✓" : "pending"}`;
    return {
      id: row.id,
      title: row.title,
      typeKey: row.typeKey,
      typeName: type?.name ?? row.typeKey,
      group: excursion ? "excursion" : "home",
      subtitle: excursion ? row.schedule || day(row.date) || type?.name || "" : own ? "Your home" : `${row.educatorName}'s home`,
      educatorId: row.educatorId,
      educatorName: row.educatorName,
      tone: state.tone,
      word: state.word,
      note: state.note,
      validUntil,
      validSort: row.status === "draft" ? null : row.expiresOn,
      signatures: row.signed.length === 2 ? "Signed" : `${signature("educator", "Educator")} · ${signature("coordinator", "Coordinator")}`,
      personalised: row.personalised,
      action: signAs && row.signed.length === 1 ? "Sign" : row.status === "draft" && canChange ? "Continue" : row.status === "active" && (state.tone === "bad" || state.tone === "warn") && canChange ? "Renew" : "View",
      archived: state.tone === "grey",
    };
  };
  const cards = rows.map(card);

  return (
    <>
      <PageTitle
        title={TITLE}
        subtitle={
          cardsView
            ? "Your home and your excursions. Each one is valid for 12 months, or until the day of a one-off excursion."
            : "The risk assessments of your educators. Each one is valid for 12 months, or until the day of a one-off excursion."
        }
      />
      <RiskBoard cards={cards} view={cardsView ? "cards" : "list"} tab={params.tab === "library" ? "library" : "mine"} archived={params.view === "archived"} people={people} />
    </>
  );
}
