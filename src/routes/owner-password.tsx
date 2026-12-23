import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { readOwnerSession } from "@/lib/auth/owner-api";
import { useI18n } from "@/lib/i18n";

function ownerText(locale: string, hant: string, hans: string, en: string) {
  if (locale === "en") return en;
  return locale === "zh-Hans" ? hans : hant;
}

export const Route = createFileRoute("/owner-password")({ head: pageHead, component: OwnerPasswordPage });

function OwnerPasswordPage() {
  const { locale } = useI18n();
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void readOwnerSession()
      .then((confirmed) => { if (!cancelled) setIsOwner(confirmed); })
      .catch(() => { if (!cancelled) setIsOwner(false); });
    return () => { cancelled = true; };
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(ownerText(locale, "新密碼至少需要 8 個字元。", "新密码至少需要 8 个字符。", "New password must be at least 8 characters."));
      return;
    }
    if (password !== confirm) {
      setError(ownerText(locale, "兩次輸入的新密碼不一致。", "两次输入的新密码不一致。", "The two entries do not match."));
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/owner-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ newPassword: password }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body?.ok !== true) {
        throw new Error(String(body?.error || `HTTP_${response.status}`));
      }
      setPassword("");
      setConfirm("");
      setDone(true);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setError(code === "OWNER_REQUIRED"
        ? ownerText(locale, "登入已失效，請先重新登入再改密碼。", "登录已失效，请先重新登录再改密码。", "Session expired. Sign in again, then change the password.")
        : ownerText(locale, "改密碼失敗，請稍後再試。", "改密码失败，请稍后再试。", "Could not change the password. Try again shortly."));
    } finally {
      setBusy(false);
    }
  }

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box" as const,
    padding: "14px 16px",
    fontSize: 17,
    borderRadius: 14,
    border: "1px solid rgba(128,128,128,.45)",
    background: "transparent",
    color: "inherit",
  };

  return (
    <main style={{ maxWidth: 420, margin: "0 auto", padding: "48px 20px 80px", boxSizing: "border-box" }}>
      <h1 style={{ fontSize: 28, lineHeight: 1.25, margin: "0 0 12px" }}>
        {ownerText(locale, "設定站主密碼", "设置站主密码", "Set owner password")}
      </h1>
      {isOwner === null ? (
        <p>{ownerText(locale, "確認登入狀態中…", "确认登录状态中…", "Checking sign-in…")}</p>
      ) : !isOwner ? (
        <>
          <p style={{ lineHeight: 1.7 }}>
            {ownerText(
              locale,
              "請先用 Face ID 或現有站主密碼登入，登入後回到這一頁設定新密碼。",
              "请先用 Face ID 或现有站主密码登录，登录后回到这一页设置新密码。",
              "Sign in with Face ID or the current owner password first, then return here to set a new one.",
            )}
          </p>
          <p>
            <Link to="/login" style={{ fontSize: 17 }}>
              {ownerText(locale, "前往登入", "前往登录", "Go to sign in")}
            </Link>
          </p>
        </>
      ) : done ? (
        <p style={{ lineHeight: 1.7 }} role="status">
          {ownerText(
            locale,
            "已更新。之後用新密碼登入，舊密碼即時失效；其他裝置的舊密碼登入會被登出，Face ID 裝置不受影響。",
            "已更新。之后用新密码登录，旧密码即时失效；其他设备的旧密码登录会被登出，Face ID 设备不受影响。",
            "Updated. Use the new password from now on; the old one stops working immediately. Old-password sessions on other devices are signed out; Face ID devices are unaffected.",
          )}
        </p>
      ) : (
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
          <p style={{ lineHeight: 1.7, margin: 0 }}>
            {ownerText(
              locale,
              "輸入新密碼，之後登入用這一組。舊密碼改完即時失效，其他裝置的舊密碼登入會被登出，Face ID 不受影響。",
              "输入新密码，之后登录用这一组。旧密码改完即时失效，其他设备的旧密码登录会被登出，Face ID 不受影响。",
              "Enter a new password for future sign-ins. The old password stops working immediately and old-password sessions on other devices are signed out; Face ID is unaffected.",
            )}
          </p>
          <label style={{ display: "grid", gap: 6 }}>
            <span>{ownerText(locale, "新密碼", "新密码", "New password")}</span>
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 6 }}>
            <span>{ownerText(locale, "再輸入一次", "再输入一次", "Enter it again")}</span>
            <input
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              style={inputStyle}
            />
          </label>
          {error ? <p role="alert" style={{ margin: 0, lineHeight: 1.6 }}>{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            style={{
              padding: "14px 20px",
              fontSize: 17,
              borderRadius: 999,
              border: "none",
              cursor: busy ? "wait" : "pointer",
            }}
          >
            {busy
              ? ownerText(locale, "更新中…", "更新中…", "Updating…")
              : ownerText(locale, "設定新密碼", "设置新密码", "Set new password")}
          </button>
        </form>
      )}
    </main>
  );
}
