import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasEnvVars } from "../utils";

// Pages that open without a session: the login and the rest of /auth (forgot password, links from emails), and the page a
// parent opens from the email of a Growth Plan round (/feedback/<code>; docs/base-growth-plan.md, point 5). That page is
// safe without login because the code is long, random and for one answer, and it shows no child.
function isPublicPath(pathname: string) {
  return pathname.startsWith("/auth") || pathname.startsWith("/feedback/");
}

export async function updateSession(request: NextRequest) {
  // The address of the request, for the server components (requireAuth sends a person to the other mode with it).
  // Always set here, so nobody can send their own.
  request.headers.set("x-nq-path", request.nextUrl.pathname + request.nextUrl.search);
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Without the Supabase variables (.env.local not created yet) the proxy does nothing.
  if (!hasEnvVars) {
    return supabaseResponse;
  }

  // Always a new client per request, never a global one.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and supabase.auth.getClaims(): it refreshes the session, and
  // removing it or moving it can log users out at random.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user && !isPublicPath(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  // Return supabaseResponse as it is. A new response must copy its cookies, or the browser and the server
  // go out of sync and the session ends early.
  return supabaseResponse;
}
