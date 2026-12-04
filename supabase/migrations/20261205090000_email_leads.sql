create table public.email_leads (
  id uuid primary key default gen_random_uuid(),
  email text unique not null check (length(email) <= 254 and email = lower(email)),
  locale text not null check (locale in ('zh-Hant','zh-Hans','en')),
  system text not null check (system in ('bazi','ziwei','qizheng','western','indian','palm','numerology')),
  consent_at timestamptz not null,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  unsubscribe_token text unique not null default replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''),
  sent_d1_at timestamptz, sent_d3_at timestamptz, sent_d7_at timestamptz
);
create index email_leads_created on public.email_leads(created_at);
alter table public.email_leads enable row level security;
revoke all on table public.email_leads from public, anon, authenticated;
grant all on table public.email_leads to service_role;

create function public.subscribe_email_lead(address text, language text, chart_system text)
returns boolean language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(2026120509);
  if exists (select 1 from public.email_leads where email = address) then
    update public.email_leads set locale = language, system = chart_system, consent_at = now(),
      unsubscribe_token = default, unsubscribed_at = null, sent_d1_at = null, sent_d3_at = null, sent_d7_at = null
      where email = address and unsubscribed_at is not null;
  else
    if (select count(*) from public.email_leads where created_at >= now() - interval '1 hour') >= 200 then
      return false;
    end if;
    insert into public.email_leads(email, locale, system, consent_at) values(address, language, chart_system, now());
  end if;
  return true;
end $$;
revoke all on function public.subscribe_email_lead(text,text,text) from public, anon, authenticated;
grant execute on function public.subscribe_email_lead(text,text,text) to service_role;
