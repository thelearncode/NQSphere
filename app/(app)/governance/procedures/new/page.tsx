import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { EditorPage } from "../editor-page";

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditorPage procedureRef={null} />
    </Suspense>
  );
}
