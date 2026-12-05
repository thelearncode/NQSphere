import Link from "next/link";
import { IdCard } from "lucide-react";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { licenceLine, type LicenceLine } from "@/lib/transport/licence";
import { cn } from "@/lib/utils";
import { Pill } from "@/components/app-shell/page-parts";
import { PrintChoice, type PrintOption } from "@/components/forms/print-choice";
import { readListOrNotFound, RecordList } from "@/components/forms/record-list";
import { printInputsOfList } from "@/components/forms/record-sheet";

// Transport of an educator (docs/base-transport.md; Irene, 05/12/2026): ONE screen for her own menu entry and for her
// file in The Team. On top, her driver licence as Documents has it (only read). Then two common lists: Vehicles and
// Car seats. A car seat is hers, not of a vehicle: "Used in" says which vehicles it moves between, and the list of
// vehicles counts them. Print / Download PDF: every active sheet, vehicles first.

export async function TransportScreen({
  ownerId,
  ownerName,
  me,
  subtitle,
  openId,
}: {
  ownerId: string;
  ownerName: string;
  me: CurrentUser;
  subtitle: string;
  openId?: string;
}) {
  const [vehicles, seats] = await Promise.all([
    readListOrNotFound("vehicles", ownerId, me),
    readListOrNotFound("car_seats", ownerId, me),
  ]);
  const active = vehicles.items.filter((v) => !v.archived);
  const licence = await licenceLine(ownerId, me, { canEdit: vehicles.canEdit, hasVehicles: active.length > 0 });

  // How many of her active car seats are "Used in" each vehicle (a count of the app, not a question).
  const counted: Record<string, number> = {};
  for (const s of seats.items.filter((i) => !i.archived)) {
    const used = s.answers.used_in;
    if (Array.isArray(used)) for (const id of used) if (typeof id === "string") counted[id] = (counted[id] ?? 0) + 1;
  }

  const about: [string, string] = ["Educator", ownerName];
  const prints: PrintOption[] = [];
  const vehicleSheets = printInputsOfList(vehicles, me, about, "Vehicle");
  const seatSheets = printInputsOfList(seats, me, about, "Car seat");
  if (vehicleSheets.length) prints.push({ key: "vehicles", label: `Vehicles (${vehicleSheets.length})`, sheets: vehicleSheets });
  if (seatSheets.length) prints.push({ key: "car_seats", label: `Car seats (${seatSheets.length})`, sheets: seatSheets });

  return (
    <>
      <div className="mb-[26px] flex items-start gap-4 pr-28">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-medium">Transport</h1>
          <p className="mt-1 text-nq-ink2">{subtitle}</p>
        </div>
        <PrintChoice options={prints} documentTitle={`Transport - ${ownerName}`} />
      </div>
      {!vehicles.canEdit && (
        <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-[13px] text-nq-ink2">
          You work with {ownerName}: you can see her transport, not change it.
        </p>
      )}
      {licence && <Licence line={licence} own={ownerId === me.id} me={me} />}

      <h2 className="mb-3 mt-7 text-lg font-medium">Vehicles</h2>
      <RecordList
        list={vehicles}
        kindKey="vehicles"
        ownerId={ownerId}
        me={me}
        about={about}
        itemLabel="Vehicle"
        icon="car"
        openId={openId}
        counts={{ label: "Car seats", byId: counted }}
      />

      <h2 className="mb-3 mt-9 text-lg font-medium">Car seats</h2>
      <RecordList
        list={seats}
        kindKey="car_seats"
        ownerId={ownerId}
        me={me}
        about={about}
        itemLabel="Car seat"
        icon="armchair"
        openId={openId}
      />
    </>
  );
}

const TONE: Record<LicenceLine["state"], { box: string; pill: "ok" | "warn" | "bad" | "neutral"; label: string }> = {
  valid: { box: "border-nq-line bg-white", pill: "ok", label: "Valid" },
  soon: { box: "border-nq-line bg-white", pill: "warn", label: "Expires soon" },
  expired: { box: "border-nq-bad/30 bg-nq-badbg", pill: "bad", label: "Expired" },
  missing: { box: "border-nq-bad/30 bg-nq-badbg", pill: "bad", label: "Missing" },
  sent_back: { box: "border-nq-bad/30 bg-nq-badbg", pill: "bad", label: "Sent back" },
  waiting: { box: "border-nq-line bg-white", pill: "neutral", label: "Waiting to be checked" },
  not_asked: { box: "border-nq-warn/30 bg-nq-warnbg", pill: "warn", label: "Not asked of her" },
};

function Licence({ line, own, me }: { line: LicenceLine; own: boolean; me: CurrentUser }) {
  const t = TONE[line.state];
  const until = line.expiresOn ? formatDate(line.expiresOn, me.profile?.dateFormat ?? "dd/mm/yyyy", timeZoneOf(me)) : null;
  const text =
    line.state === "not_asked"
      ? `She has a vehicle, but her ${line.name.toLowerCase()} is on "Don't ask her" in her Documents. Ask her again if she drives the children.`
      : line.state === "missing"
        ? `Required for educators. ${own ? "Upload it in My Documents" : "She uploads it in My Documents"}; it is checked there, like every document.`
        : line.state === "sent_back"
          ? "The last one was sent back: see why in Documents."
          : until
            ? `${line.state === "expired" ? "Expired on" : "Valid until"} ${until}`
            : "From Documents";
  return (
    <div className={cn("flex items-center gap-3.5 rounded-[14px] border px-5 py-3.5", t.box)}>
      <IdCard className="size-5 shrink-0 text-nq-ink3" strokeWidth={1.75} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{line.name}</span>
          <span className="text-[13px] text-nq-ink3">· from {own ? "My Documents" : "her documents"}</span>
          <Pill tone={t.pill}>{t.label}</Pill>
        </span>
        <span className="mt-0.5 block text-[13px] text-nq-ink2">{text}</span>
      </span>
      <Link
        href={line.href}
        className="shrink-0 rounded-lg border border-nq-line2 bg-white px-3 py-1.5 text-[13px] hover:bg-nq-hover"
      >
        {own ? "Open My Documents" : "Open her documents"}
      </Link>
    </div>
  );
}
