import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

// The links of the Supabase emails (invitation, password reset, change of email) land here with a token.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/";
  // Only addresses of this app: "/x" yes, "//other.site" or "https://..." no.
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  if (token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) {
      // The invitation is accepted: the person goes from "invited" to "active" and gets the codes of their role.
      if (type === "invite") {
        const { error: activateError } = await supabase.rpc("activate_my_account");
        if (activateError) {
          redirect(`/auth/error?error=${encodeURIComponent(`Could not activate the account: ${activateError.message}`)}`);
        }
      }
      redirect(next);
    }
    redirect(`/auth/error?error=${encodeURIComponent(error.message)}`);
  }

  redirect(`/auth/error?error=${encodeURIComponent("No token hash or type")}`);
}
