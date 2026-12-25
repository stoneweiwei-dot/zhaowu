begin;

-- 2026-12-25: quiz deep-result unlock, single tier A$14.90 AUD (quiz-result).
alter table public.report_purchase_entitlements
  drop constraint if exists report_purchase_entitlements_product_id_check;

alter table public.report_purchase_entitlements
  add constraint report_purchase_entitlements_product_id_check
    check (product_id in ('quick', 'system', 'bundle', 'novel-vol1', 'quiz-result'));

alter table public.report_purchase_entitlements
  drop constraint if exists report_purchase_product_scope_check;

alter table public.report_purchase_entitlements
  add constraint report_purchase_product_scope_check
    check (
      (product_id = 'bundle' and system_id is null)
      or (product_id = 'novel-vol1' and system_id is null)
      or (product_id = 'quiz-result' and system_id is null)
      or (product_id in ('quick', 'system') and system_id is not null)
    );

alter table public.report_purchase_entitlements
  drop constraint if exists report_purchase_product_amount_check;

alter table public.report_purchase_entitlements
  add constraint report_purchase_product_amount_check
    check (
      (product_id in ('system', 'bundle', 'novel-vol1', 'quiz-result') and amount_cents = 0)
      or (product_id = 'quick' and currency = 'usd' and amount_cents = 199)
      or (
        product_id = 'system'
        and (
          (currency = 'usd' and amount_cents in (499, 990, 1690, 1999))
          or (currency = 'aud' and amount_cents in (1490, 2490))
          or (currency = 'cny' and amount_cents in (6800, 10800))
        )
      )
      or (
        product_id = 'bundle'
        and (
          (currency = 'usd' and amount_cents in (999, 1999, 2690))
          or (currency = 'aud' and amount_cents = 3990)
          or (currency = 'cny' and amount_cents = 16800)
        )
      )
      or (product_id = 'novel-vol1' and currency = 'aud' and amount_cents in (0, 990))
      or (product_id = 'quiz-result' and currency = 'aud' and amount_cents in (0, 1490))
    );

commit;
