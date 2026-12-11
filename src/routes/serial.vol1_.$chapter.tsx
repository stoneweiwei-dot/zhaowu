import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import { SerialChapterView } from "@/components/serial-reader";

export const Route = createFileRoute("/serial/vol1_/$chapter")({
  head: pageHead,
  component: SerialVol1ChapterPage,
});

function SerialVol1ChapterPage() {
  const { chapter } = Route.useParams();
  return <SerialChapterView chapterSlug={chapter} />;
}
