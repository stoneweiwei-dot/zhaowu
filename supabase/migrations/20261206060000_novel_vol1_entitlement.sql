begin;

-- Additive only: allow the serial volume-1 one-time AUD 9.90 entitlement.
-- Existing quick / system / bundle amounts and currencies stay valid.

alter table public.report_purchase_entitlements
  drop constraint if exists report_purchase_entitlements_product_id_check;

alter table public.report_purchase_entitlements
  add constraint report_purchase_entitlements_product_id_check
    check (product_id in ('quick', 'system', 'bundle', 'novel-vol1'));

alter table public.report_purchase_entitlements
  drop constraint if exists report_purchase_product_scope_check;

alter table public.report_purchase_entitlements
  add constraint report_purchase_product_scope_check
    check (
      (product_id = 'bundle' and system_id is null)
      or (product_id = 'novel-vol1' and system_id is null)
      or (product_id in ('quick', 'system') and system_id is not null)
    );

alter table public.report_purchase_entitlements
  drop constraint if exists report_purchase_product_amount_check;

alter table public.report_purchase_entitlements
  add constraint report_purchase_product_amount_check
    check (
      (product_id = 'quick' and currency = 'usd' and amount_cents = 199)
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
      or (product_id = 'novel-vol1' and currency = 'aud' and amount_cents = 990)
    );

commit;
