import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import { SerialVol1TocView } from "@/components/serial-reader";

export const Route = createFileRoute("/serial/vol1")({ head: pageHead, component: NovelVol1Page });

function NovelVol1Page() {
  return <SerialVol1TocView />;
}
