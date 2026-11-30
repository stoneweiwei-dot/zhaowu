# ZHAOWU Platform Contract — Cloudflare Pages

**Contract ID:** `ZW-CF-2026.11.29-v1.0`  
**Status:** `SINGLE ACTIVE PLATFORM CONTRACT` (Issue [#1180](https://github.com/stoneweiwei-dot/zhaowu/issues/1180))  
**Authority:** Governs hosting, deployment, release verification, and docs-only deploy rules for **ZHAOWU / 昭梧**. Conflicting older statements declaring Vercel `stone-zhaowu-official` as the sole active production host in `AGENTS.md`, `docs/CURRENT-STATE.md`, `docs/INSTRUCTION-REGISTRY.md`, and related docs are **SUPERSEDED / HISTORICAL**.

---

## 1. Platform Contract (Intended Rule Set)

- **Production platform:** Cloudflare Pages
- **Designated production project name:** `zhaowu-prod`
- **Canonical origin:** `https://zhao-wu.com/`
- **Source of truth for code:** GitHub `stoneweiwei-dot/zhaowu`, branch `main`
- **Unique handoff board:** [Issue #1](https://github.com/stoneweiwei-dot/zhaowu/issues/1)
- **Build vs. publish/deploy gate:**
  - GitHub Actions (`.github/workflows/cloudflare-pages.yml`) builds the app and uploads a prebuilt `dist/` artifact (`wrangler.toml` specifies `name = "zhaowu-prod"` and `pages_build_output_dir = "dist"`).
  - Building `dist/` does **not** authorize or complete a production release. Publishing/deploying still requires explicit owner approval and must be verified against:
    1. the exact intended runtime commit SHA,
    2. the Cloudflare Pages deployment state,
    3. `https://zhao-wu.com/release.json` matching the intended commit SHA, and
    4. real site behaviour on the affected routes and assets.
- **Docs-only / governance-only commit rule:**
  - Pure governance/documentation commits (`docs/**`, `**/*.md`) must **not** trigger a production deploy.
  - When `main` advances only by docs/governance commits, Production is not stale if `https://zhao-wu.com/release.json` matches the latest intended runtime commit SHA.
- **Zero-cost & single-production discipline:**
  - Keep A$0/month hosting posture unless the owner explicitly approves paid infrastructure.
  - Do not create parallel production hosts, unapproved preview deployments, or redundant CI/deploy churn. Non-production Pages uploads are restricted to explicit `workflow_dispatch` with a non-`main` `preview_branch`.

---

## 2. Current Reality & Unverified Items (Do Not Over-Claim)

- **Live site observed state:** Live `https://zhao-wu.com/` is already served from Cloudflare Pages and tracks GitHub `main` (`https://zhao-wu.com/release.json` matches `main` after deploys).
- **CI direct-upload job status:** In `.github/workflows/cloudflare-pages.yml`, the `deploy` job (**"Direct upload to zhaowu-prod"**) is still **SKIPPED** in GitHub Actions because `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are not configured as repository secrets.
- **UNVERIFIED items (explicitly unverified until owner confirms and runtime checks pass):**
  1. **Account/project cutover to `zhaowu-prod`:** Whether the account has finished cutting over from the older Git-integrated `zhaowu` Pages project to `zhaowu-prod` (and whether `zhaowu` Git builds have been retired) is **UNVERIFIED**.
  2. **Custom domain, DNS, and `www` parity on `zhaowu-prod`:** Custom domain binding (`zhao-wu.com`, `www.zhao-wu.com`), TLS, and `www` redirect parity on `zhaowu-prod` are **UNVERIFIED**.
  3. **Runtime bindings/secrets on `zhaowu-prod`:** Whether all server-only secrets/variables required by `functions/api/*.js` are populated in `zhaowu-prod` is **UNVERIFIED**.
  4. **Cron execution migration:** `.github/workflows/zhaowu-autopublish-daily.yml` calls `https://zhao-wu.com/api/owner-session?action=cron.autopublish` with `CRON_SECRET`; end-to-end Cron execution against Cloudflare Pages Functions on `zhaowu-prod` is **UNVERIFIED**.
  5. **Same-origin proxy parity:** Whether `public/_redirects` (`/sb/auth/v1/*`, `/sb/rest/v1/*`, `/sb/functions/v1/*`, `/sb/storage/v1/object/public/*`, `/api/gallery-ingest-finalize`) behaves equivalently in production on `zhaowu-prod` is **UNVERIFIED**.
  6. **Security header parity:** Whether `public/_headers` (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `X-Robots-Tag`, cache headers, and CORS/`Access-Control-Allow-Origin` behaviour) matches all production expectations on `zhaowu-prod` is **UNVERIFIED**.

---

## 3. Runtime Bindings & Edge Functions

`functions/api/*.js` adapt the `api/*.js` handlers using Cloudflare Workers Node compatibility (`wrangler.toml`: `compatibility_date = "2026-11-21"`, `compatibility_flags = ["nodejs_compat", "nodejs_compat_populate_process_env"]`).

Before relying on owner, music, social, or Mingshu API routes on `zhaowu-prod`, configure and verify server-only secrets/variables in the `zhaowu-prod` Pages project (or Wrangler secrets) — status currently **UNVERIFIED**:

- `ZHAOWU_OWNER_ACCOUNT_SHA256`
- `ZHAOWU_OWNER_KEY_SHA256` (if used by owner password verification / rotation)
- `ZHAOWU_OWNER_BRIDGE_SECRET`
- `ZHAOWU_OWNER_MUSIC_GITHUB_TOKEN`
- `MINGSHU_API_ORIGIN`
- `CRON_SECRET` (for `cron.autopublish` on `/api/owner-session`)
- Any additional non-public `process.env` names read by `api/`, `functions/api/`, and `lib/` (e.g., Threads/Meta/Supabase server variables if enabled)

Security boundaries:

- **Never** add Stripe secrets, Supabase service-role/secret keys, database credentials, Meta/Threads secrets, owner hashes/secrets, or `CRON_SECRET` to `VITE_*` client build variables.
- Checkout and webhook continue to run as Supabase Edge Functions. `PUBLIC_SITE_ORIGINS` on Supabase Edge Functions should include `https://zhao-wu.com` if needed (the Stripe checkout function already allows that origin; `www.zhao-wu.com` is not in that allowlist unless intentionally added).

---

## 4. Remaining Vercel References and Why They Stay

This contract updates governance to Cloudflare Pages without deleting historical evidence, rollback paths, or runtime dependencies:

1. **`api/*.js` handlers:** Retained because `functions/api/*.js` Pages Functions import and wrap these handlers directly, and existing API/auth tests validate them.
2. **`vercel.json`:** Retained as legacy configuration, rollback reference, and because existing repository tests (`scripts/vercel-deployment.test.mjs`, `scripts/vercel-deployment-policy.test.mjs`, `scripts/security-headers.test.mjs`, `scripts/route-meta.test.mjs`, `scripts/seo-timing-guide.test.mjs`, `scripts/governance-lock.test.mjs`, etc.) and legacy workflows still inspect it until explicitly migrated in separate PRs.
3. **`stone-zhaowu-official` / `stone-zhaowu-official.vercel.app` references in code/docs (`src/lib/supabase-config.ts`, `docs/DOMAIN.md`, historical notes):** Retained for non-breaking compatibility and rollback/audit traceability. Host-based redirects from the legacy `.vercel.app` alias are Vercel-only; Pages does not need them to serve `zhao-wu.com`.
4. **Historical change reports, closeout logs, and dated instructions (`docs/change-reports/*`, `docs/closeout/*`, `docs/INSTRUCTION-REGISTRY.md`, `docs/CURRENT-STATE.md`, `docs/STANDBY-BACKUP-PLAN.md`):** Preserved intact as historical audit records; outdated "Vercel is the only live host" statements are marked `SUPERSEDED / HISTORICAL` rather than erased.
