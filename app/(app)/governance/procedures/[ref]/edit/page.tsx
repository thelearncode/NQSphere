import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { EditorPage } from "../../editor-page";

type Props = { params: Promise<{ ref: string }> };

async function Editor({ params }: Props) {
  const { ref } = await params;
  return <EditorPage procedureRef={ref} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Editor params={params} />
    </Suspense>
  );
}
