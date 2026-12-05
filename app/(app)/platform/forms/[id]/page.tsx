import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { DEFINITION_COLUMNS, type DefinitionRow } from "@/lib/forms/read";
import { PageLoading } from "@/components/app-shell/page-parts";
import { DesignPage } from "@/components/forms/design-page";

// Platform -> Forms -> one design: the base of a kind or the copy of a service (components/forms/design-page.tsx).
async function PlatformFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAuth(AUTH.PLATFORM_FORMS_MANAGE);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("form_definitions")
    .select(`${DEFINITION_COLUMNS}, services(name)`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not read the form: ${error.message}`);
  if (!data) notFound();
  const row = data as unknown as DefinitionRow & { services: { name: string } | null };
  return <DesignPage row={row} me={me} back={{ href: "/platform/forms", label: "Forms" }} serviceName={row.services?.name ?? null} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlatformFormPage params={params} />
    </Suspense>
  );
}
