import { EditorScreen } from "@/components/procedures/editor-screen";
import { procedureScope } from "@/lib/procedures/scope";

/** The editor in the service's own menu. */
export async function EditorPage({ procedureRef }: { procedureRef: string | null }) {
  return <EditorScreen scope={await procedureScope(null)} procedureRef={procedureRef} />;
}
