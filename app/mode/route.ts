import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { MODE_COOKIE, MODE_NOTE_COOKIE, isModeRole } from "@/lib/auth/modes";

/**
 * Changes the mode of a person who is both Coordinator and Service Admin, and goes to `next` (default: Home).
 * /mode?to=SERVICE_ADMIN&next=/todo. `jump=1` = the app did it by itself (a link of the other mode): a note cookie lives
 * a few seconds so the page can say "Switched to Admin mode" with a way back. The cookie is only a preference: a person
 * without both roles gets nothing changed. A normal request, not a Server Action: the page is then drawn from scratch
 * with the new mode (a Server Action would redraw it with the person already read).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const to = params.get("to");
  // Only an address of this app: starts with one slash.
  const wanted = params.get("next") ?? "/";
  const next = wanted.startsWith("/") && !wanted.startsWith("//") ? wanted : "/";

  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/auth/login", request.url));

  const response = NextResponse.redirect(new URL(next, request.url));
  if (user.modes && isModeRole(to) && (to === user.modes.active || to === user.modes.other)) {
    response.cookies.set(MODE_COOKIE, to, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    if (params.get("jump") === "1" && to !== user.modes.active) {
      response.cookies.set(MODE_NOTE_COOKIE, to, { path: "/", maxAge: 30, sameSite: "lax" });
    }
  }
  return response;
}
