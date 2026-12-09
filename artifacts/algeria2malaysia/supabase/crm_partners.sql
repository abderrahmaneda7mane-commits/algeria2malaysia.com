-- =====================================================================
-- Algeria2Malaysia CRM — Partners & commissions (run AFTER crm_schema.sql)
-- Safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Partners (influencers, students in Malaysia, agents…)
-- ---------------------------------------------------------------------
create table if not exists public.partners (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  name           text not null,
  code           text not null unique check (code ~ '^[A-Z0-9_-]{2,24}$'),
  kind           text not null default 'influencer'
                 check (kind in ('influencer', 'student', 'agent', 'other')),
  phone          text,
  email          text,
  payout_method  text,
  notes          text,
  active         boolean not null default true,
  -- secret for the read-only partner page /partner/<token>
  portal_token   text not null unique default encode(gen_random_bytes(24), 'hex')
);

alter table public.partners enable row level security;

drop policy if exists partners_team_all on public.partners;
create policy partners_team_all on public.partners
  for all to authenticated
  using (public.is_crm_member())
  with check (public.is_crm_member());

-- ---------------------------------------------------------------------
-- 2. New lead columns
-- ---------------------------------------------------------------------
alter table public.leads add column if not exists partner_id      uuid references public.partners (id) on delete set null;
alter table public.leads add column if not exists partner_ref     text;  -- what the client said / raw code
alter table public.leads add column if not exists program_type    text not null default 'university';
alter table public.leads add column if not exists duration_months integer;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'leads_program_type_check') then
    alter table public.leads add constraint leads_program_type_check
      check (program_type in ('university', 'institute'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'leads_duration_months_check') then
    alter table public.leads add constraint leads_duration_months_check
      check (duration_months is null or duration_months between 1 and 96);
  end if;
end;
$$;

create index if not exists leads_partner_idx on public.leads (partner_id);

-- ---------------------------------------------------------------------
-- 3. Commission rules (editable from the CRM)
-- ---------------------------------------------------------------------
create table if not exists public.commission_rules (
  id            uuid primary key default gen_random_uuid(),
  program_type  text not null check (program_type in ('university', 'institute')),
  min_months    integer not null default 0,
  max_months    integer,             -- null = no upper limit
  amount_eur    numeric(10, 2) not null check (amount_eur >= 0),
  label         text not null
);

alter table public.commission_rules enable row level security;

drop policy if exists commission_rules_team_all on public.commission_rules;
create policy commission_rules_team_all on public.commission_rules
  for all to authenticated
  using (public.is_crm_member())
  with check (public.is_crm_member());

insert into public.commission_rules (program_type, min_months, max_months, amount_eur, label)
select * from (values
  ('university', 0,  null::integer, 150.00, 'جامعة — أي مدة'),
  ('institute',  0,  2,             50.00,  'معهد — أقل من 3 أشهر'),
  ('institute',  3,  5,             75.00,  'معهد — 3 إلى 5 أشهر'),
  ('institute',  6,  11,            100.00, 'معهد — 6 إلى 11 شهر'),
  ('institute',  12, null::integer, 150.00, 'معهد — سنة أو أكثر')
) as v(program_type, min_months, max_months, amount_eur, label)
where not exists (select 1 from public.commission_rules);

create or replace function public.commission_amount(p_type text, p_months integer)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select amount_eur from public.commission_rules
  where program_type = p_type
    and (p_type = 'university' or p_months is not null)
    and coalesce(p_months, 0) >= min_months
    and (max_months is null or coalesce(p_months, 0) <= max_months)
  order by min_months desc
  limit 1;
$$;

-- ---------------------------------------------------------------------
-- 4. Commissions (one per lead, created automatically)
--    pending  = deposit paid / visa in progress
--    earned   = student arrived & started — you owe the partner
--    paid     = you paid the partner
--    cancelled= student dropped out
-- ---------------------------------------------------------------------
create table if not exists public.commissions (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  lead_id        uuid not null unique references public.leads (id) on delete cascade,
  partner_id     uuid not null references public.partners (id) on delete cascade,
  amount_eur     numeric(10, 2),
  manual_amount  boolean not null default false,
  status         text not null default 'pending'
                 check (status in ('pending', 'earned', 'paid', 'cancelled')),
  earned_at      timestamptz,
  paid_at        timestamptz,
  paid_method    text,
  note           text
);

create index if not exists commissions_partner_idx on public.commissions (partner_id);

alter table public.commissions enable row level security;

drop policy if exists commissions_team_all on public.commissions;
create policy commissions_team_all on public.commissions
  for all to authenticated
  using (public.is_crm_member())
  with check (public.is_crm_member());

-- Keep the commission in step with the lead's stage
create or replace function public.leads_sync_commission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.commissions%rowtype;
  v_status   text;
  v_amount   numeric;
begin
  select * into v_existing from public.commissions where lead_id = new.id;

  -- Partner removed or changed: drop an unpaid commission (re-created below if needed)
  if v_existing.id is not null and v_existing.status <> 'paid'
     and (new.partner_id is null or new.partner_id <> v_existing.partner_id) then
    delete from public.commissions where id = v_existing.id;
    v_existing := null;
  end if;

  if new.partner_id is null then
    return new;
  end if;

  v_status := case
    when new.stage in ('deposit', 'visa') then 'pending'
    when new.stage = 'arrived' then 'earned'
    when new.stage = 'lost' then 'cancelled'
    else null
  end;

  if v_existing.id is null then
    if v_status in ('pending', 'earned') then
      insert into public.commissions (lead_id, partner_id, amount_eur, status, earned_at)
      values (new.id, new.partner_id, public.commission_amount(new.program_type, new.duration_months),
              v_status, case when v_status = 'earned' then now() end);
    end if;
    return new;
  end if;

  if v_existing.status = 'paid' then
    return new;  -- never touch a paid commission
  end if;

  v_amount := case when v_existing.manual_amount then v_existing.amount_eur
                   else public.commission_amount(new.program_type, new.duration_months) end;

  update public.commissions
     set amount_eur = v_amount,
         status     = coalesce(v_status, case when v_existing.status = 'cancelled' then 'cancelled' else 'pending' end),
         earned_at  = case when coalesce(v_status, '') = 'earned' then coalesce(v_existing.earned_at, now()) else null end
   where id = v_existing.id;
  return new;
end;
$$;

drop trigger if exists leads_sync_commission on public.leads;
create trigger leads_sync_commission
  after insert or update of stage, partner_id, program_type, duration_months on public.leads
  for each row execute function public.leads_sync_commission();

-- ---------------------------------------------------------------------
-- 5. Website forms remember the referral code (?ref= / /r/CODE)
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
  v_ref      text := upper(left(trim(coalesce(payload ->> 'ref', '')), 24));
  v_details  jsonb := coalesce(payload -> 'details', '{}'::jsonb);
  v_partner  uuid;
  v_existing uuid;
begin
  if v_source not in ('website_consultation', 'website_apply') then
    raise exception 'invalid source';
  end if;
  if length(v_details::text) > 8000 then
    raise exception 'payload too large';
  end if;

  if v_phone like '00%' then
    v_phone := substr(v_phone, 3);
  elsif v_phone ~ '^0[5-7][0-9]{8}$' then
    v_phone := '213' || substr(v_phone, 2);
  end if;
  v_phone := left(v_phone, 20);

  if v_name = '' and v_phone = '' and v_email = '' then
    raise exception 'empty lead';
  end if;

  if v_ref <> '' then
    select id into v_partner from public.partners where code = v_ref and active;
  end if;

  if v_phone <> '' then
    select id into v_existing from public.leads where phone = v_phone order by created_at desc limit 1;
  end if;

  if v_existing is not null then
    insert into public.lead_activities (lead_id, kind, body, author)
    values (v_existing, 'system',
            'أرسل نموذجاً جديداً من الموقع (' || v_source || ')' ||
            case when v_program <> '' then ' — ' || v_program else '' end ||
            case when v_ref <> '' then ' — كود: ' || v_ref else '' end,
            'website');
    -- First partner wins: only attach if the lead has none yet
    update public.leads
       set details    = details || jsonb_build_object(v_source, v_details),
           partner_id = coalesce(partner_id, v_partner),
           partner_ref = coalesce(partner_ref, nullif(v_ref, ''))
     where id = v_existing;
    return;
  end if;

  insert into public.leads (full_name, phone, email, program, university, source, stage, details, partner_id, partner_ref)
  values (nullif(v_name, ''), nullif(v_phone, ''), nullif(v_email, ''), nullif(v_program, ''),
          coalesce(nullif(v_univ, ''), 'APU'), v_source, 'new',
          jsonb_build_object(v_source, v_details), v_partner, nullif(v_ref, ''));
end;
$$;

revoke all on function public.submit_website_lead(jsonb) from public;
grant execute on function public.submit_website_lead(jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. Read-only partner page: /partner/<portal_token>
--    Shows masked names only — never phones or emails.
-- ---------------------------------------------------------------------
create or replace function public.partner_portal(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_partner public.partners%rowtype;
begin
  if p_token is null or length(p_token) < 32 then
    return null;
  end if;
  select * into v_partner from public.partners where portal_token = p_token and active;
  if v_partner.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'name', v_partner.name,
    'code', v_partner.code,
    'leads', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', coalesce(
          split_part(trim(l.full_name), ' ', 1) ||
          case when position(' ' in trim(l.full_name)) > 0
               then ' ' || left(split_part(trim(l.full_name), ' ', 2), 1) || '.' else '' end,
          'عميل'),
        'program', l.program,
        'program_type', l.program_type,
        'stage', l.stage,
        'created_at', l.created_at,
        'commission_status', c.status,
        'commission_eur', c.amount_eur
      ) order by l.created_at desc)
      from public.leads l
      left join public.commissions c on c.lead_id = l.id
      where l.partner_id = v_partner.id
    ), '[]'::jsonb),
    'rules', coalesce((
      select jsonb_agg(jsonb_build_object('label', r.label, 'amount_eur', r.amount_eur) order by r.program_type desc, r.min_months)
      from public.commission_rules r
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.partner_portal(text) from public;
grant execute on function public.partner_portal(text) to anon, authenticated;

-- Live updates for the commissions page
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'commissions'
  ) then
    alter publication supabase_realtime add table public.commissions;
  end if;
end;
$$;
