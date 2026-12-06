async function jsonOrEmpty(response: Response) {
  return response.json().catch(() => ({})) as Promise<Record<string, unknown>>;
}

export async function ownerSignIn(email: string, secret: string): Promise<"owner" | "tester"> {
  const response = await fetch("/api/owner-login", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, secret }),
  });
  const body = await jsonOrEmpty(response);
  if (!response.ok) {
    throw new Error(body.error === "INVALID_OWNER_CREDENTIAL" ? "帳號或站主密碼不正確。" : "站主登入暫時不可用。");
  }
  clearOwnerSessionRead();
  return body.mode === "tester" ? "tester" : "owner";
}

let pendingOwnerSession: Promise<Record<string, unknown>> | undefined;

export function clearOwnerSessionRead() {
  pendingOwnerSession = undefined;
}

export function readOwnerSessionDetails() {
  if (!pendingOwnerSession) {
    const pending = fetch("/api/owner-session", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }).then(response => response.ok ? jsonOrEmpty(response) : {}).catch(() => ({})).finally(() => {
      if (pendingOwnerSession === pending) clearOwnerSessionRead();
    });
    pendingOwnerSession = pending;
  }
  return pendingOwnerSession;
}

export async function readOwnerSession() {
  const body = await readOwnerSessionDetails();
  return body.authenticated === true;
}

export async function ownerSignOut() {
  await fetch("/api/owner-logout", {
    method: "POST",
    credentials: "include",
  }).catch(() => undefined);
  clearOwnerSessionRead();
}
