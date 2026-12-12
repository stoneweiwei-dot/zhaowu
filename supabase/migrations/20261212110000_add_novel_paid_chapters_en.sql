BEGIN;

-- Private author material: optional canonical English manuscript column for Chapters 4-6 (never seeded in Git).
ALTER TABLE public.novel_paid_chapters
  ADD COLUMN IF NOT EXISTS body_en text
  CHECK (body_en IS NULL OR (btrim(body_en) <> '' AND octet_length(body_en) <= 65536));

COMMIT;
