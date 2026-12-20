import { Suspense } from "react";
import { HeaderActions } from "@/components/app-shell/header-actions";
import { ModeBand, ModeNoteGate } from "@/components/app-shell/mode-band";
import { MobileMenuButton, MobileMenuProvider, ShellAside } from "@/components/app-shell/mobile-menu";
import { Sidebar, SidebarSkeleton } from "@/components/app-shell/sidebar";
import { MenuTodayGate } from "@/components/weekly-menu/today-gate";

// The frame of the app for every logged-in person and every role (docs/base-bocetos.md, base-menu-basico.md): white
// sidebar with the person's menu and the communication bar, the bell and the photo at the top right, the page in the
// middle. What depends on the person is read inside <Suspense> (cacheComponents): the frame shows at once.
// On a phone (below md) the sidebar hides behind a Menu button and the communication bar stays at the bottom
// (components/app-shell/mobile-menu.tsx).
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <MobileMenuProvider>
      <div className="grid min-h-svh bg-nq-page text-sm text-nq-ink md:grid-cols-[260px_minmax(0,1fr)]">
        <ShellAside>
          <Suspense fallback={<SidebarSkeleton />}>
            <Sidebar />
          </Suspense>
        </ShellAside>
        <div className="relative min-w-0">
          <div className="flex items-center px-4 pt-4 md:absolute md:right-8 md:top-7 md:z-10 md:p-0">
            <MobileMenuButton />
            <div className="ml-auto">
              <Suspense fallback={null}>
                <HeaderActions />
              </Suspense>
            </div>
          </div>
          <main className="px-4 pb-24 pt-4 md:px-8 md:py-7">{children}</main>
        </div>
        {/* Admin mode (a person who is also Coordinator): the band at the top and the violet accent; and the note when the app changed the mode by itself. */}
        <Suspense fallback={null}>
          <ModeBand />
          <ModeNoteGate />
        </Suspense>
        {/* The educator's reminder when today's menu is not published (docs/base-weekly-menu.md). */}
        <Suspense fallback={null}>
          <MenuTodayGate />
        </Suspense>
      </div>
    </MobileMenuProvider>
  );
}
