BEGIN;

CREATE TABLE IF NOT EXISTS public.ai_team_status (
  id text PRIMARY KEY,
  display_name text NOT NULL,
  role text NOT NULL,
  status text NOT NULL DEFAULT 'idle' CHECK (status IN ('running', 'idle', 'waiting', 'error', 'paused')),
  current_task text NOT NULL DEFAULT '',
  progress_note text NOT NULL DEFAULT '',
  quota_note text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_decision_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('pr', 'publish', 'spend', 'ops')),
  ref_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'skipped', 'done')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by text,
  result_note text
);

CREATE INDEX IF NOT EXISTS ai_decision_cards_status_created_idx
  ON public.ai_decision_cards (status, created_at DESC);

ALTER TABLE public.ai_team_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_team_status FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_decision_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_decision_cards FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ai_team_status FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.ai_decision_cards FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.ai_team_status TO service_role;
GRANT ALL ON TABLE public.ai_decision_cards TO service_role;

INSERT INTO public.ai_team_status (id, display_name, role, status, current_task, progress_note, quota_note)
VALUES
  ('baize', '白澤仙君', '總管／派工', 'idle', '', '初始種子，待接即時回報', ''),
  ('antigravity', 'Antigravity', '程式', 'idle', '', '初始種子，待接即時回報', ''),
  ('muse', 'Muse', '設計／社群', 'idle', '', '初始種子，待接即時回報', ''),
  ('qingluan', '青鸞仙使', '內容', 'idle', '', '初始種子，待接即時回報', ''),
  ('workbuddy', 'WorkBuddy', '文案／營運文件', 'idle', '', '初始種子，待接即時回報', ''),
  ('chatgpt', 'ChatGPT', '分析', 'idle', '', '初始種子，待接即時回報', '')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.ai_decision_cards (id, title, summary, category, ref_url, status)
VALUES (
  '00000000-0000-4000-8000-000000001351',
  'PR #1351 昭梧排盤結果區折疊收合優化',
  '回訪時把已存排盤結果收成精簡列，待 Stone 決定是否合併',
  'pr',
  'https://github.com/stoneweiwei-dot/zhaowu/pull/1351',
  'pending'
)
ON CONFLICT (id) DO NOTHING;

COMMIT;
