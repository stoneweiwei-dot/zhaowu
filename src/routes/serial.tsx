import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import { parseLanguagePath } from "@/lib/language-routing";
import { SerialLandingView } from "@/components/serial-reader";

export const Route = createFileRoute("/serial")({ head: pageHead, component: SerialIndexPage });

function SerialIndexPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const rest = parseLanguagePath(pathname).rest.replace(/\/+$/, "") || "/";
  if (rest !== "/serial") return <Outlet />;
  return <SerialLandingView />;
}
