import Link from "next/link";
import { PageTitle, Panel } from "@/components/app-shell/page-parts";

export default function NotFound() {
  return (
    <>
      <PageTitle title="Page not found" />
      <Panel className="max-w-xl">
        <p>This page does not exist, or you do not have access to it.</p>
        <Link href="/" className="mt-2 inline-block text-[13px] text-nq-acc hover:underline">
          Back to Home
        </Link>
      </Panel>
    </>
  );
}
