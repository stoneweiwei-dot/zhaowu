BEGIN;

-- Private author material: manuscripts for chapters 4-6 stay in Supabase, never in Git.
ALTER TABLE public.novel_paid_chapters
  DROP CONSTRAINT IF EXISTS novel_paid_chapters_chapter_id_check;

ALTER TABLE public.novel_paid_chapters
  ADD CONSTRAINT novel_paid_chapters_chapter_id_check
  CHECK (chapter_id IN ('vol1/ch04', 'vol1/ch05', 'vol1/ch06'));

COMMIT;
