import { Suspense } from "react";
import { FamilyForm } from "@/components/feedback/family-form";
import { lookupFeedbackLink } from "@/lib/growth/feedback-public";

// The page a parent opens from the email of a Growth Plan round (docs/base-growth-plan.md, point 5). Outside the login
// (proxy.ts lets /feedback through); the code in the address is the only key. It shows the name of the educator and of the
// service, never a child.

const longDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh w-full items-start justify-center bg-muted/40 p-6 md:p-10">
      <div className="flex w-full max-w-xl flex-col gap-6">
        <p className="text-center text-xl font-semibold tracking-tight">NQSphere</p>
        <div className="rounded-[14px] border border-nq-line bg-white px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

async function FeedbackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await lookupFeedbackLink(token);
  if ("problem" in link) {
    return (
      <Frame>
        <p className="text-lg font-medium">
          {link.problem === "answered" ? "You have already answered. Thank you!" : "This link is not valid"}
        </p>
        <p className="mt-2 text-sm text-nq-ink2">
          {link.problem === "answered"
            ? "Each link can be answered once."
            : "The feedback may have closed. If you think this is a mistake, ask the person who emailed you."}
        </p>
      </Frame>
    );
  }
  const f = link.found;
  return (
    <Frame>
      <div className="mb-5 space-y-1">
        <h1 className="text-xl font-medium">Feedback about {f.educator}</h1>
        <p className="text-sm text-nq-ink2">
          {f.service && `${f.service} · `}It takes about 3 minutes. Please answer by {longDate(f.closesOn)}.
        </p>
      </div>
      <FamilyForm token={token} form={f.form} educator={f.educator} coordinator={f.coordinator} />
    </Frame>
  );
}

export default function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<p className="p-10 text-center text-sm text-nq-ink2">Loading...</p>}>
      <FeedbackPage params={params} />
    </Suspense>
  );
}
