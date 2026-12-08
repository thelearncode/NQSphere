import { PreviewPage } from "@/components/courses/manage/pages";

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  return <PreviewPage scope="platform" params={params} searchParams={searchParams} />;
}
