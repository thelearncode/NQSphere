import { EditorPage } from "@/components/courses/manage/pages";

export default function Page({ params }: { params: Promise<{ courseId: string }> }) {
  return <EditorPage scope="service" params={params} />;
}
