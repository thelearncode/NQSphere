import { PreviewPage } from "@/components/courses/manage/pages";

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  return <PreviewPage scope="service" params={params} searchParams={searchParams} />;
}
