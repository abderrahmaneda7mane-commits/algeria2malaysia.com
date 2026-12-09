-- =====================================================================
-- Algeria2Malaysia CRM — WhatsApp link click tracking (run AFTER crm_partners.sql)
-- Every open of algeria2malaysia.com/wa/CODE (or /r/CODE) is counted for the partner.
-- Safe to re-run.
-- =====================================================================

create table if not exists public.referral_clicks (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  partner_id  uuid not null references public.partners (id) on delete cascade,
  visitor     text,                     -- random id kept in the visitor's browser (counts people, not clicks)
  source      text,                     -- instagram / tiktok / facebook / snapchat / whatsapp / x / youtube / telegram / direct / other
  device      text,                     -- mobile / desktop
  target      text not null default 'whatsapp'   -- whatsapp / site
);

create index if not exists referral_clicks_partner_idx on public.referral_clicks (partner_id, created_at desc);

alter table public.referral_clicks enable row level security;

drop policy if exists referral_clicks_team_read on public.referral_clicks;
create policy referral_clicks_team_read on public.referral_clicks
  for select to authenticated using (public.is_crm_member());

-- Called by the link page before it opens WhatsApp. Visitors can only add a click, never read.
create or replace function public.track_referral_click(
  p_code text, p_visitor text default null, p_source text default null,
  p_device text default null, p_target text default 'whatsapp')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner uuid;
  v_visitor text := left(regexp_replace(coalesce(p_visitor, ''), '[^a-zA-Z0-9-]', '', 'g'), 40);
  v_source  text := lower(coalesce(p_source, ''));
begin
  select id into v_partner from public.partners
   where code = upper(left(trim(coalesce(p_code, '')), 24)) and active;
  if v_partner is null then
    return;
  end if;

  if v_source not in ('instagram', 'tiktok', 'facebook', 'snapchat', 'whatsapp', 'x', 'youtube', 'telegram', 'direct', 'other') then
    v_source := 'other';
  end if;

  -- Same person opening the link again within 30 minutes counts once
  if v_visitor <> '' and exists (
    select 1 from public.referral_clicks
     where partner_id = v_partner and visitor = v_visitor and created_at > now() - interval '30 minutes'
  ) then
    return;
  end if;

  -- Flood guard
  if (select count(*) from public.referral_clicks
       where partner_id = v_partner and created_at > now() - interval '1 hour') > 3000 then
    return;
  end if;

  insert into public.referral_clicks (partner_id, visitor, source, device, target)
  values (v_partner, nullif(v_visitor, ''), v_source,
          case when p_device in ('mobile', 'desktop') then p_device end,
          case when p_target = 'site' then 'site' else 'whatsapp' end);
end;
$$;

revoke all on function public.track_referral_click(text, text, text, text, text) from public;
grant execute on function public.track_referral_click(text, text, text, text, text) to anon, authenticated;

-- Totals per partner for the CRM partners table (team only)
create or replace function public.partner_click_stats()
returns table (partner_id uuid, clicks bigint, people bigint, last7 bigint)
language sql
stable
security definer
set search_path = public
as $$
  select c.partner_id,
         count(*),
         count(distinct coalesce(c.visitor, c.id::text)),
         count(*) filter (where c.created_at > now() - interval '7 days')
    from public.referral_clicks c
   where public.is_crm_member()
   group by c.partner_id;
$$;

revoke all on function public.partner_click_stats() from public;
grant execute on function public.partner_click_stats() to authenticated;

-- ---------------------------------------------------------------------
-- Partner page data, now with link analytics.
-- Shows masked names only — never phones or emails.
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
  v_today   date := (now() at time zone 'Africa/Algiers')::date;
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
    'since', v_partner.created_at,
    'leads', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', coalesce(nullif(
          split_part(trim(l.full_name), ' ', 1) ||
          case when position(' ' in trim(l.full_name)) > 0
               then ' ' || left(split_part(trim(l.full_name), ' ', 2), 1) || '.' else '' end, ''),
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
    ), '[]'::jsonb),
    'clicks', jsonb_build_object(
      'total',  (select count(*) from public.referral_clicks where partner_id = v_partner.id),
      'people', (select count(distinct coalesce(visitor, id::text)) from public.referral_clicks where partner_id = v_partner.id),
      'last7',  (select count(*) from public.referral_clicks where partner_id = v_partner.id and created_at > now() - interval '7 days'),
      'daily', (
        select jsonb_agg(jsonb_build_object('day', d.day, 'n', coalesce(x.n, 0)) order by d.day)
        from (select generate_series(v_today - 29, v_today, interval '1 day')::date as day) d
        left join (
          select (created_at at time zone 'Africa/Algiers')::date as day, count(*) as n
            from public.referral_clicks
           where partner_id = v_partner.id and created_at > now() - interval '31 days'
           group by 1
        ) x on x.day = d.day
      ),
      'sources', coalesce((
        select jsonb_agg(jsonb_build_object('source', s.source, 'n', s.n) order by s.n desc)
        from (
          select coalesce(source, 'other') as source, count(*) as n
            from public.referral_clicks where partner_id = v_partner.id group by 1
        ) s
      ), '[]'::jsonb),
      'recent', coalesce((
        select jsonb_agg(jsonb_build_object('at', r.created_at, 'source', r.source, 'device', r.device) order by r.created_at desc)
        from (
          select created_at, source, device from public.referral_clicks
           where partner_id = v_partner.id order by created_at desc limit 8
        ) r
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.partner_portal(text) from public;
grant execute on function public.partner_portal(text) to anon, authenticated;
