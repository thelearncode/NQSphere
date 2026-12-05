import Link from "next/link";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Reading the address (?error=...) happens inside <Suspense>, so the rest of the page can be prerendered (cacheComponents).
async function ErrorContent({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <p className="text-sm text-muted-foreground">
      {error ? `Code error: ${error}` : "An unspecified error occurred."}
    </p>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <AuthPage>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Sorry, something went wrong.</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Suspense>
            <ErrorContent searchParams={searchParams} />
          </Suspense>
          <Link href="/auth/login" className="text-sm underline underline-offset-4">
            Back to login
          </Link>
        </CardContent>
      </Card>
    </AuthPage>
  );
}
