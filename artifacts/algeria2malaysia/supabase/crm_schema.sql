-- =====================================================================
-- Algeria2Malaysia CRM — Phase 1 schema
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to re-run: every statement is idempotent.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. Team members allowed into the CRM (manage from the SQL editor)
-- ---------------------------------------------------------------------
create table if not exists public.crm_members (
  email        text primary key,
  display_name text,
  created_at   timestamptz not null default now()
);

alter table public.crm_members enable row level security;

create or replace function public.is_crm_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.crm_members
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_crm_member() from public;
grant execute on function public.is_crm_member() to authenticated;

drop policy if exists crm_members_read on public.crm_members;
create policy crm_members_read on public.crm_members
  for select to authenticated using (public.is_crm_member());

-- ---------------------------------------------------------------------
-- 2. Leads
-- ---------------------------------------------------------------------
create table if not exists public.leads (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  full_name       text,
  phone           text,                 -- international digits, e.g. 213555123456
  email           text,
  wilaya          text,

  who             text check (who in ('student', 'parent')),
  university      text default 'APU',
  program         text,                 -- Cybersecurity / AI / FinTech / free text
  level           text check (level in ('bac', 'bac_2027', 'university', 'other')),
  budget          text check (budget in ('ok', 'thinking', 'over')),
  passport        text check (passport in ('yes', 'no')),
  intake          text,                 -- e.g. "March 2027"

  grade           text check (grade in ('A', 'B', 'C')),
  stage           text not null default 'new'
                  check (stage in ('new', 'contacted', 'file', 'deposit', 'visa', 'arrived', 'lost')),
  source          text not null default 'whatsapp'
                  check (source in ('whatsapp', 'website_consultation', 'website_apply', 'manual', 'referral', 'other')),
  ad_video        text check (ad_video in ('cyber', 'ai', 'fintech', 'general')),

  best_call_time  text,
  next_follow_up  date,
  assigned_to     text,
  lost_reason     text,
  bot_summary     text,
  details         jsonb not null default '{}'::jsonb
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_phone_idx      on public.leads (phone);
create index if not exists leads_stage_idx      on public.leads (stage);
create index if not exists leads_follow_up_idx  on public.leads (next_follow_up);

alter table public.leads enable row level security;

drop policy if exists leads_team_all on public.leads;
create policy leads_team_all on public.leads
  for all to authenticated
  using (public.is_crm_member())
  with check (public.is_crm_member());

-- ---------------------------------------------------------------------
-- 3. Activity timeline (notes, calls, stage changes)
-- ---------------------------------------------------------------------
create table if not exists public.lead_activities (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references public.leads (id) on delete cascade,
  created_at  timestamptz not null default now(),
  author      text default (auth.jwt() ->> 'email'),
  kind        text not null default 'note'
              check (kind in ('note', 'call', 'whatsapp', 'stage', 'system')),
  body        text not null
);

create index if not exists lead_activities_lead_idx on public.lead_activities (lead_id, created_at desc);

alter table public.lead_activities enable row level security;

drop policy if exists lead_activities_team_all on public.lead_activities;
create policy lead_activities_team_all on public.lead_activities
  for all to authenticated
  using (public.is_crm_member())
  with check (public.is_crm_member());

-- ---------------------------------------------------------------------
-- 4. Triggers: keep updated_at fresh, log stage / grade changes
-- ---------------------------------------------------------------------
create or replace function public.leads_before_update()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists leads_before_update on public.leads;
create trigger leads_before_update
  before update on public.leads
  for each row execute function public.leads_before_update();

create or replace function public.leads_log_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.stage is distinct from old.stage then
    insert into public.lead_activities (lead_id, kind, body, author)
    values (new.id, 'stage', old.stage || ' → ' || new.stage, auth.jwt() ->> 'email');
  end if;
  if new.grade is distinct from old.grade then
    insert into public.lead_activities (lead_id, kind, body, author)
    values (new.id, 'stage', 'التصنيف: ' || coalesce(old.grade, '—') || ' → ' || coalesce(new.grade, '—'),
            auth.jwt() ->> 'email');
  end if;
  return new;
end;
$$;

drop trigger if exists leads_log_changes on public.leads;
create trigger leads_log_changes
  after update on public.leads
  for each row execute function public.leads_log_changes();

-- ---------------------------------------------------------------------
-- 5. Public website forms → CRM (the only thing anonymous visitors can do)
--    Visitors cannot read anything; they can only call this function.
-- ---------------------------------------------------------------------
create or replace function public.submit_website_lead(payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source   text := payload ->> 'source';
  v_name     text := left(trim(coalesce(payload ->> 'full_name', '')), 120);
  v_email    text := left(trim(coalesce(payload ->> 'email', '')), 160);
  v_phone    text := regexp_replace(coalesce(payload ->> 'phone', ''), '\D', '', 'g');
  v_program  text := left(trim(coalesce(payload ->> 'program', '')), 160);
  v_univ     text := left(trim(coalesce(payload ->> 'university', '')), 120);
  v_details  jsonb := coalesce(payload -> 'details', '{}'::jsonb);
  v_existing uuid;
begin
  if v_source not in ('website_consultation', 'website_apply') then
    raise exception 'invalid source';
  end if;
  if length(v_details::text) > 8000 then
    raise exception 'payload too large';
  end if;

  -- Algerian local numbers: 0XXXXXXXXX → 213XXXXXXXXX
  if v_phone like '00%' then
    v_phone := substr(v_phone, 3);
  elsif v_phone ~ '^0[5-7][0-9]{8}$' then
    v_phone := '213' || substr(v_phone, 2);
  end if;
  v_phone := left(v_phone, 20);

  if v_name = '' and v_phone = '' and v_email = '' then
    raise exception 'empty lead';
  end if;

  -- Same phone already in the CRM → add to its timeline instead of a duplicate
  if v_phone <> '' then
    select id into v_existing from public.leads where phone = v_phone order by created_at desc limit 1;
  end if;

  if v_existing is not null then
    insert into public.lead_activities (lead_id, kind, body, author)
    values (v_existing, 'system',
            'أرسل نموذجاً جديداً من الموقع (' || v_source || ')' ||
            case when v_program <> '' then ' — ' || v_program else '' end,
            'website');
    update public.leads
       set details = details || jsonb_build_object(v_source, v_details)
     where id = v_existing;
    return;
  end if;

  insert into public.leads (full_name, phone, email, program, university, source, stage, details)
  values (nullif(v_name, ''), nullif(v_phone, ''), nullif(v_email, ''), nullif(v_program, ''),
          coalesce(nullif(v_univ, ''), 'APU'), v_source, 'new',
          jsonb_build_object(v_source, v_details));
end;
$$;

revoke all on function public.submit_website_lead(jsonb) from public;
grant execute on function public.submit_website_lead(jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. Live updates in the CRM (new leads appear without refreshing)
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'leads'
  ) then
    alter publication supabase_realtime add table public.leads;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Add your team (edit the emails, then run this part)
--    Each person must ALSO exist in Authentication → Users.
-- ---------------------------------------------------------------------
-- insert into public.crm_members (email, display_name) values
--   ('you@example.com', 'Abderrahmane')
-- on conflict (email) do nothing;
