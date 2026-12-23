import { pageHead } from "@/lib/route-meta";
import { useDisplayLanguage } from "@/lib/display-language";
import { customerChrome } from "@/lib/customer-chrome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { validateMemberForm, type MemberMode } from "@/lib/auth/member-form";
import {
  loginVisitor,
  logoutVisitor,
  registerVisitor,
  requestVisitorPasswordReset,
  startVisitorPasswordRecovery,
  updateVisitorPassword,
  useVisitor,
  VisitorAuthError,
} from "@/lib/auth/visitor";

export const Route = createFileRoute("/member")({ head: pageHead, component: MemberPage });

type Mode = MemberMode;

function MemberPage() {
  const { language } = useDisplayLanguage();
  const tx = useCallback((hant: string, hans: string, en: string) => customerChrome(hant, hans, en), [language]);
  const { visitor, pending } = useVisitor();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

  useEffect(() => {
    void startVisitorPasswordRecovery()
      .then((session) => { if (session) { setMode("reset"); setError(""); } })
      .catch((err) => {
        const code = err instanceof Error ? err.message : "";
        setMode("forgot");
        setError(code === "RESET_LINK_INVALID"
          ? tx("重設連結已失效或已使用，請重新申請。", "重置链接已失效或已使用，请重新申请。", "This reset link is invalid or has expired. Request a new one." )
          : tx("無法確認重設連結，請重新申請。", "无法确认重置链接，请重新申请。", "The reset link could not be verified. Request a new one."));
      });
  }, [tx]);

  const errorText: Record<string, string> = {
    INVALID_EMAIL: tx("Email 格式不正確。", "Email 格式不正确。", "That email address looks invalid."),
    PASSWORD_MISMATCH: tx("兩次輸入的密碼不一致。", "两次输入的密码不一致。", "The passwords do not match."),
    INVALID_PASSWORD: tx("密碼需要 8 到 72 個字元。", "密码需要 8 到 72 个字符。", "Password must be 8 to 72 characters."),
    EMAIL_EXISTS: tx("這個 Email 已註冊，請直接登入。", "这个 Email 已注册，请直接登录。", "This email is already registered. Please sign in."),
    RATE_LIMITED: tx("嘗試次數太多，請一小時後再試。", "尝试次数太多，请一小时后再试。", "Too many attempts. Please try again in an hour."),
    BAD_CREDENTIALS: tx("Email 或密碼不正確。", "Email 或密码不正确。", "Incorrect email or password."),
    NETWORK: tx("連線失敗或逾時，請檢查網路後再試。", "连接失败或超时，请检查网络后再试。", "Connection failed or timed out. Check your network and try again."),
    FAILED: tx("操作失敗，請稍後再試。", "操作失败，请稍后再试。", "Something went wrong. Please try again."),
  };

  function changeMode(next: Mode) {
    if (busy) return;
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    const cleanEmail = email.trim().toLowerCase();
    const validation = validateMemberForm(mode, cleanEmail, password, confirmPassword);
    if (validation) { setError(errorText[validation]); return; }
    setBusy(true);
    try {
      if (mode === "forgot") {
        await requestVisitorPasswordReset(cleanEmail);
        setNotice(tx(
          "如果這個信箱已註冊，重設連結就會寄出。請查看收件匣與垃圾郵件。",
          "如果这个邮箱已注册，重置链接就会寄出。请查看收件箱和垃圾邮件。",
          "If an account exists for that email, a reset link has been sent. Check your inbox and spam folder.",
        ));
        return;
      }
      if (mode === "reset") {
        await updateVisitorPassword(password);
        setPassword("");
        setConfirmPassword("");
        setNotice(tx("密碼已更新，你已登入。", "密码已更新，你已登录。", "Your password has been updated, and you are signed in."));
        setMode("login");
        return;
      }
      if (mode === "signup") await registerVisitor(cleanEmail, password, name);
      await loginVisitor(cleanEmail, password);
      setPassword("");
    } catch (err) {
      const code = err instanceof VisitorAuthError ? err.code : "FAILED";
      setError(errorText[code] ?? errorText.FAILED);
      if (code === "EMAIL_EXISTS") setMode("login");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-1 h-12 w-full rounded-lg border border-line bg-cream px-4 text-base outline-none focus:border-cinnabar";
  const title = mode === "reset"
    ? tx("設定新密碼", "设置新密码", "Set a new password")
    : mode === "forgot"
      ? tx("找回密碼", "找回密码", "Reset your password")
      : visitor
        ? tx("我的帳號", "我的账号", "My account")
        : mode === "login"
          ? tx("會員登入", "会员登录", "Sign in")
          : tx("建立帳號", "创建账号", "Create account");

  return (
    <main className="mx-auto max-w-md space-y-5" data-member-page>
      <section className="seal-border rounded-xl bg-cream/95 p-6 sm:p-8">
        <p className="text-xs tracking-[0.28em] text-cinnabar">{tx("會員", "会员", "Member")}</p>
        <h1 className="mt-1 font-display text-3xl">{title}</h1>
        <p className="mt-3 text-sm leading-7 text-ink-soft">
          {tx("排盤與試讀免登入，深入內容依項目付費。跨裝置同步尚未開放；註冊或登入不會備份或還原既有報告與購買權限，請保留原瀏覽器資料。註冊不需要收驗證信。", "排盘与试读免登录，深入内容按项目付费。跨设备同步尚未开放；注册或登录不会备份或恢复已有报告与购买权限，请保留原浏览器数据。注册不需要收验证邮件。", "Charting and previews need no sign-in; deeper content is purchased separately. Cross-device sync is not available yet. Signing up or in does not back up or restore existing reports or purchases. Keep your original browser data. No confirmation email is needed.")}
        </p>
        <p className="mt-2 text-sm leading-7 text-ink-soft">
          {tx("小說卷一買過但看不到？先回購買時的瀏覽器，到卷一頁用「恢復購買」，不要重複付款。", "小说卷一买过但看不到？先回购买时的浏览器，到卷一页用「恢复购买」，不要重复付款。", "Bought Volume 1 but cannot see it? Return to the purchase browser and use Restore purchase on the Volume 1 page. Do not pay again.")}{" "}
          <a className="underline underline-offset-4" href="https://novel.zhao-wu.com/vol1/#buy">{tx("前往卷一恢復", "前往卷一恢复", "Restore Volume 1")}</a>
        </p>
        {error ? <p ref={errorRef} id="member-form-error" role="alert" tabIndex={-1} className="mt-4 rounded-md border border-cinnabar/30 bg-cinnabar/5 px-4 py-3 text-sm text-cinnabar-deep">{error}</p> : null}
        {busy ? <p role="status" aria-live="polite" className="mt-4 text-sm text-ink-soft">{tx("處理中…", "处理中…", "Working…")}</p> : null}
        {notice ? <p role="status" className="mt-4 rounded-lg border border-line bg-paper/60 px-4 py-3 text-sm leading-6 text-ink-soft">{notice}</p> : null}

        {pending && mode !== "forgot" && mode !== "reset" ? <div className="mt-6 h-24 animate-pulse rounded-lg bg-paper-deep" /> : visitor && mode !== "reset" && mode !== "forgot" ? (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg border border-line bg-paper/60 px-4 py-3 text-sm">
              {tx("已登入：", "已登录：", "Signed in as ")}<b className="break-all">{visitor.email}</b>
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/history" className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream px-5 text-sm">{tx("我的報告", "我的报告", "My reports")}</Link>
              <Link to="/" className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream px-5 text-sm">{tx("回首頁", "回首页", "Home")}</Link>
              <button type="button" onClick={() => void logoutVisitor()} className="min-h-11 rounded-full border border-line bg-paper/60 px-5 text-sm text-ink-soft">{tx("登出", "登出", "Sign out")}</button>
            </div>
          </div>
        ) : (
          <>
            {mode === "login" || mode === "signup" ? (
              <div className="mt-6 grid grid-cols-2 gap-1 rounded-full border border-line bg-paper/60 p-1" role="tablist">
                {(["login", "signup"] as const).map((value) => (
                  <button key={value} type="button" role="tab" aria-selected={mode === value} disabled={busy} onClick={() => changeMode(value)} className={`min-h-11 rounded-full text-sm font-medium ${mode === value ? "bg-wood text-cream" : "text-ink-soft"}`}>
                    {value === "login" ? tx("登入", "登录", "Sign in") : tx("註冊", "注册", "Sign up")}
                  </button>
                ))}
              </div>
            ) : null}
            <form noValidate aria-busy={busy} onSubmit={onSubmit} className="mt-5 space-y-4">
              {mode === "signup" ? (
                <label className="block text-sm"><span>{tx("暱稱（選填）", "昵称（选填）", "Nickname (optional)")}</span>
                  <input className={field} value={name} maxLength={40} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
                </label>
              ) : null}
              {mode !== "reset" ? (
                <label className="block text-sm"><span>Email</span>
                  <input className={field} type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
              ) : null}
              {mode === "login" || mode === "signup" || mode === "reset" ? (
                <label className="block text-sm"><span>{tx("密碼（至少 8 個字元）", "密码（至少 8 个字符）", "Password (8+ characters)")}</span>
                  <input className={field} type="password" autoComplete={mode === "signup" || mode === "reset" ? "new-password" : "current-password"} required minLength={8} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} />
                </label>
              ) : null}
              {mode === "reset" ? (
                <label className="block text-sm"><span>{tx("再次輸入新密碼", "再次输入新密码", "Confirm new password")}</span>
                  <input className={field} type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </label>
              ) : null}
              <button type="submit" disabled={busy} className="min-h-12 w-full rounded-full bg-cinnabar px-5 text-base font-medium text-cream disabled:opacity-50">
                {busy ? tx("處理中…", "处理中…", "Working…") : mode === "login" ? tx("登入", "登录", "Sign in") : mode === "signup" ? tx("建立帳號並登入", "创建账号并登录", "Create account and sign in") : mode === "reset" ? tx("更新密碼", "更新密码", "Update password") : tx("寄送重設連結", "发送重置链接", "Send reset link")}
              </button>
            </form>
            <p className="mt-4 text-xs leading-6 text-ink-mute">
              {mode === "login" ? <button type="button" disabled={busy} className="underline" onClick={() => changeMode("forgot")}>{tx("忘記密碼？", "忘记密码？", "Forgot password?")}</button> : null}
              {mode === "forgot" || mode === "reset" ? <button type="button" disabled={busy} className="underline" onClick={() => changeMode("login")}>{tx("返回登入", "返回登录", "Back to sign in")}</button> : null}
              {mode === "signup" ? tx("註冊後可用信箱重設密碼。", "注册后可用邮箱重置密码。", "You can reset your password by email after signing up.") : null}
            </p>
          </>
        )}
      </section>
    </main>
  );
}
