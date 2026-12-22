import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import gearHtml from "@/lib/ganzhi-gear.html?raw";

export const Route = createFileRoute("/knowledge/ganzhi-gear")({
  head: pageHead,
  component: GanzhiGear,
});

function GanzhiGear() {
  return (
    <main className="mx-auto max-w-4xl pb-16">
      <iframe
        title="干支齒輪模型"
        srcDoc={gearHtml}
        className="h-[86vh] w-full rounded-2xl border-0"
        sandbox="allow-scripts"
      />
    </main>
  );
}
