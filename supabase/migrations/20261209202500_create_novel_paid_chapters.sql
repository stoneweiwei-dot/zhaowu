BEGIN;

-- Private author material: never seed or store manuscript text in Git.
CREATE TABLE public.novel_paid_chapters (
  chapter_id text PRIMARY KEY CHECK (chapter_id = 'vol1/ch04'),
  body text NOT NULL CHECK (btrim(body) <> '' AND octet_length(body) <= 65536)
);
ALTER TABLE public.novel_paid_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.novel_paid_chapters FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.novel_paid_chapters FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.novel_paid_chapters TO service_role;

COMMIT;
