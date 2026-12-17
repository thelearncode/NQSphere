"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";

// Closing it, or opening Weekly Menu, hides it for the rest of that day in that session (riskcare, 28/11/2026).

const nothing = () => () => {};

export function TodayGateWindow({ seenKey, day }: { seenKey: string; day: string }) {
  const onMenu = usePathname().startsWith("/care/weekly-menu");
  // On the server it counts as seen: nothing is drawn until the browser says otherwise.
  const seen = useSyncExternalStore(
    nothing,
    () => sessionStorage.getItem(seenKey) === "1",
    () => true,
  );
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (onMenu) sessionStorage.setItem(seenKey, "1");
  }, [onMenu, seenKey]);
  const close = () => {
    sessionStorage.setItem(seenKey, "1");
    setClosed(true);
  };
  return (
    <Modal open={!seen && !closed && !onMenu} onClose={close} title="The menu for today is not published">
      <div className="space-y-4">
        <p className="text-sm text-nq-ink2">
          Parents can&apos;t see what you offer today, {day}. It takes a minute: write it or copy another week, then publish.
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close}>
            Close
          </Button>
          <Button asChild>
            <Link href="/care/weekly-menu" onClick={close}>
              Open Weekly Menu
            </Link>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
