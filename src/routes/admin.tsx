import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { pageHead } from "@/lib/route-meta";

export const Route = createFileRoute("/admin")({ head: pageHead, component: AdminRedirectPage });

function AdminRedirectPage() {
  const { user, isPending } = useCurrentUserState();
  const navigate = useNavigate();

  useEffect(() => {
    if (isPending) return;
    void navigate({ to: user?.isOwner ? "/account" : "/login", replace: true });
  }, [isPending, navigate, user?.isOwner]);

  return (
    <main className="mx-auto max-w-md px-5 py-16 text-center text-sm text-ink-mute" role="status">
      …
    </main>
  );
}
