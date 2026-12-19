import Link from "next/link";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth-page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmEmailForm } from "@/components/people/confirm-email-form";
import { readPendingChange } from "@/lib/people/email-change";

// The link of the email sent to the NEW address (Irene, 19/12/2026): it only shows what will change and asks to confirm.
// The change is made by the button, not by opening the page, so a program that scans the links of an email can't use it.
// Reading the address (?token=...) happens inside <Suspense> (cacheComponents).
async function Content({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const pending = token ? await readPendingChange(token) : { state: "missing" as const };

  if (pending.state !== "ok") {
    const text =
      pending.state === "used"
        ? "This link was already used."
        : pending.state === "expired"
          ? "This link has expired. Ask your admin for a new one."
          : "This link is not valid.";
    return (
      <>
        <CardHeader>
          <CardTitle className="text-2xl">Change of email</CardTitle>
          <CardDescription>{text}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/auth/login" className="text-sm underline underline-offset-4">
            Back to login
          </Link>
        </CardContent>
      </>
    );
  }
  return (
    <>
      <CardHeader>
        <CardTitle className="text-2xl">Confirm your new email</CardTitle>
        <CardDescription>
          {pending.name ? `${pending.name}, from now on` : "From now on"} you will log in to NQSphere with{" "}
          <strong>{pending.newEmail}</strong>. Your password stays the same.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ConfirmEmailForm token={token!} />
      </CardContent>
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return (
    <AuthPage>
      <Card>
        <Suspense>
          <Content searchParams={searchParams} />
        </Suspense>
      </Card>
    </AuthPage>
  );
}
