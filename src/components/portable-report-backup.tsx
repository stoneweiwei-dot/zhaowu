import { useState, type FormEvent } from "react";
import { customerChrome as t } from "@/lib/customer-chrome";
import { resolveReportAccess } from "@/lib/report-access";
import { restoreLocalReport, type LocalReport } from "@/lib/local-report-history";
import {
  decryptReportBackup, encryptReportBackup,
  MAX_REPORT_BACKUP_BYTES, MIN_REPORT_PASSPHRASE_LENGTH,
} from "@/lib/portable-report-backup";

export function PortableReportBackup({ reports }: { reports: LocalReport[] }) {
  const [mode, setMode] = useState<"export" | "import">("import");
  const [reportId, setReportId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [passphrase, setPassphrase] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const selection = reports.find(row => row.result.id === reportId) ?? reports[0];

  const fail = (message: string) => { setFailed(true); setMessage(message); };
  function choose(next: typeof mode) {
    setMode(next);
    setPassphrase("");
    setConfirm("");
    setMessage("");
    setFailed(false);
  }

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    setFailed(false);
    if (!globalThis.crypto?.subtle) {
      fail(t("此瀏覽器無法使用加密備份，請在 HTTPS 網站用新版瀏覽器開啟。", "此浏览器无法使用加密备份，请在 HTTPS 网站用新版浏览器打开。", "Encrypted backups require a modern browser on HTTPS."));
      return;
    }
    if (passphrase.length < MIN_REPORT_PASSPHRASE_LENGTH || passphrase.length > 256 || (mode === "export" && passphrase !== confirm)) {
      fail(t("請輸入 12–256 字元的密碼；下載時兩次輸入須相同。", "请输入 12–256 字符的密码；下载时两次输入须相同。", "Use 12–256 characters. When exporting, both entries must match."));
      return;
    }
    setBusy(true);
    try {
      if (mode === "export") {
        if (!selection) return;
        const access = await resolveReportAccess("bazi");
        if (access.level !== "system" || access.revoked) {
          fail(t("尚未確認這台裝置的付費權益，未建立備份。若已付款，請使用原付款完成連結核對，不要再次付款。", "尚未确认这台设备的付费权益，未创建备份。若已付款，请使用原付款完成链接核对，不要再次付款。", "No backup was created because paid access was not verified. If you already paid, open the original checkout return link. Do not pay again."));
          return;
        }
        const data = await encryptReportBackup(selection, passphrase);
        const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
        try {
          const link = document.createElement("a");
          link.href = url;
          link.download = "zhaowu-report.zwb";
          document.body.appendChild(link);
          link.click();
          link.remove();
        } finally {
          window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
        }
        setMessage(t("已產生加密備份。請把檔案與密碼分開保管。", "已生成加密备份。请把文件与密码分开保管。", "Encrypted backup generated. Keep the file and passphrase separately."));
      } else {
        if (!file || !file.size || file.size > MAX_REPORT_BACKUP_BYTES) {
          fail(t("請選擇有效的備份檔（上限 2 MB）。", "请选择有效的备份文件（上限 2 MB）。", "Choose a valid backup file (up to 2 MB)."));
          return;
        }
        const result = restoreLocalReport(await decryptReportBackup(await file.text(), passphrase));
        if (result === "unavailable") {
          fail(t("此瀏覽器無法儲存報告，沒有變更本機紀錄。", "此浏览器无法保存报告，没有更改本机记录。", "This browser could not save the report. No local record was changed."));
          return;
        }
        setMessage(result === "restored"
          ? t("原命書已匯入。可在下方點「閱讀報告」。", "原命书已导入。可在下方点击「阅读报告」。", "Original report restored. Select Read report below.")
          : t("這份命書已在本機，沒有覆蓋舊紀錄。", "这份命书已在本机，没有覆盖旧记录。", "This report is already on this device. Nothing was overwritten."));
        setFile(null);
        setFileKey(key => key + 1);
      }
      setPassphrase("");
      setConfirm("");
    } catch {
      fail(mode === "import"
        ? t("無法匯入。請核對備份檔與密碼；本機紀錄未變更。", "无法导入。请核对备份文件与密码；本机记录未更改。", "Could not restore. Check the file and passphrase; local records were not changed.")
        : t("無法建立備份，本機報告仍保留。", "无法创建备份，本机报告仍保留。", "Could not create a backup. The local report is unchanged."));
    } finally {
      setBusy(false);
    }
  }

  const passwordLabel = t("備份密碼", "备份密码", "Backup passphrase");
  return <details className="zw-saved-report-card" data-portable-report-backup>
    <summary className="min-h-11 cursor-pointer"><strong>{t("換裝置：備份與匯入命書", "换设备：备份与导入命书", "Move a report to another device")}</strong></summary>
    <p>{t(
      "先在有付費權益的原裝置下載加密備份，再用新裝置匯入。檔案不會上傳到昭梧；請另存密碼，遺失無法重設。",
      "先在有付费权益的原设备下载加密备份，再用新设备导入。文件不会上传到昭梧；请另存密码，遗失无法重设。",
      "Export an encrypted backup on the original device with verified paid access, then import it here on the new device. The file is not uploaded to Zhaowu. The passphrase cannot be reset.",
    )}</p>
    <p>{t(
      "備份只還原原命書，不含付款憑證。已付費請先在新裝置用原付款完成連結核對權益，不要再次付款。沒有舊裝置、備份或原付款連結時，請保留收據以便核對。",
      "备份只恢复原命书，不含付款凭证。已付费请先在新设备用原付款完成链接核对权益，不要再次付款。没有旧设备、备份或原付款链接时，请保留收据以便核对。",
      "The backup restores the original report, not its payment credentials. To check paid access on the new device, open the original checkout return link first. Do not pay again. If you no longer have the old device, backup or link, keep your receipt for verification.",
    )}</p>
    <div className="flex flex-wrap gap-2">
      {reports.length > 0 && <button type="button" disabled={busy} aria-pressed={mode === "export"} onClick={() => choose("export")}>{t("下載加密備份", "下载加密备份", "Export encrypted backup")}</button>}
      <button type="button" disabled={busy} aria-pressed={mode === "import"} onClick={() => choose("import")}>{t("匯入加密備份", "导入加密备份", "Import encrypted backup")}</button>
    </div>
    <form className="mt-3 grid gap-2" onSubmit={run}>
      {mode === "export" && selection ? <label className="grid gap-1">{t("要備份的命書", "要备份的命书", "Report to back up")}
        <select className="min-h-11 w-full rounded border border-line bg-cream px-3" value={selection.result.id} disabled={busy} onChange={event => setReportId(event.target.value)}>
          {reports.map(row => <option key={row.result.id} value={row.result.id}>{row.result.question}</option>)}
        </select></label> : <label className="grid gap-1">{t("備份檔案", "备份文件", "Backup file")}
        <input className="min-h-11 w-full" key={fileKey} type="file" accept=".zwb,application/json" disabled={busy} required onChange={event => setFile(event.target.files?.[0] ?? null)} />
      </label>}
      <label className="grid gap-1">{passwordLabel}
        <input className="min-h-11 w-full rounded border border-line bg-cream px-3" type="password" autoComplete="off" required minLength={12} maxLength={256}
          value={passphrase} disabled={busy} onChange={event => setPassphrase(event.target.value)} />
      </label>
      {mode === "export" && <label className="grid gap-1">{t("確認備份密碼", "确认备份密码", "Confirm backup passphrase")}
        <input className="min-h-11 w-full rounded border border-line bg-cream px-3" type="password" autoComplete="off" required minLength={12} maxLength={256}
          value={confirm} disabled={busy} onChange={event => setConfirm(event.target.value)} />
      </label>}
      <div><button type="submit" disabled={busy}>{busy ? t("處理中…", "处理中…", "Working…") :
        mode === "export" ? t("加密並下載", "加密并下载", "Encrypt and download") : t("解密並匯入", "解密并导入", "Decrypt and restore")}</button></div>
    </form>
    {message && <p role={failed ? "alert" : "status"}>{message}</p>}
  </details>;
}
