BEGIN;

ALTER TABLE public.novel_paid_chapters
  DROP CONSTRAINT IF EXISTS novel_paid_chapters_chapter_id_check;

ALTER TABLE public.novel_paid_chapters
  ADD CONSTRAINT novel_paid_chapters_chapter_id_check
  CHECK (chapter_id ~ '^vol1/ch[0-9]{2}$');

COMMIT;
