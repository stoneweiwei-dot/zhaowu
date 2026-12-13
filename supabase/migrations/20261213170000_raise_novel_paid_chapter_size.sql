-- Long chapters (e.g. vol1/ch19 English ~70KB) exceed 64KB; raise the cap to 128KB.
ALTER TABLE public.novel_paid_chapters DROP CONSTRAINT novel_paid_chapters_body_check;
ALTER TABLE public.novel_paid_chapters ADD CONSTRAINT novel_paid_chapters_body_check
  CHECK (btrim(body) <> '' AND octet_length(body) <= 131072);
ALTER TABLE public.novel_paid_chapters DROP CONSTRAINT novel_paid_chapters_body_en_check;
ALTER TABLE public.novel_paid_chapters ADD CONSTRAINT novel_paid_chapters_body_en_check
  CHECK (body_en IS NULL OR (btrim(body_en) <> '' AND octet_length(body_en) <= 131072));
