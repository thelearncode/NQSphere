import { PageTitle } from "@/components/app-shell/page-parts";
import { SegmentedLinks } from "@/components/app-shell/segmented-links";
import { BASE_PATH } from "@/lib/meetings/types";

/** The title of the three views of Meetings and Decisions, with the buttons of the one shown. */
export function MeetingsHeader({ subtitle, children }: { subtitle: string; children?: React.ReactNode }) {
  return (
    <>
      <PageTitle
        title="Meetings and Decisions"
        subtitle={subtitle}
        beside={
          <SegmentedLinks
            options={[
              { href: BASE_PATH, label: "Decisions" },
              { href: `${BASE_PATH}/meetings`, label: "Meetings" },
              { href: `${BASE_PATH}/actions`, label: "Actions" },
            ]}
          />
        }
      />
      {children && <div className="mb-4 flex flex-wrap justify-end gap-2">{children}</div>}
    </>
  );
}
