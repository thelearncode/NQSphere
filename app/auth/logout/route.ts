import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Log out (the avatar menu posts a form here). Done on the server, not with the browser client: in the browser
 * signOut waits for a lock that other tabs or a token refresh can hold, and the menu stayed on "Logging out..."
 * (Irene, 05/12/2026). Only this browser is logged out (scope local): the same person on another device stays in.
 * The answer is a full page load of the login, so nothing of the person stays in the browser's memory.
 */
export async function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/auth/login", request.url), { status: 303 });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  await supabase.auth.signOut({ scope: "local" });

  // Whatever Supabase answered, the session cookies go: the person asked to leave.
  for (const { name } of request.cookies.getAll()) {
    if (name.startsWith("sb-")) response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return response;
}
