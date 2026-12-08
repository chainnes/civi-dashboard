-- User-facing copy for the Habi PH rebrand. Does not rename tables, columns, or app.civi_host.
-- app.civi_host stays: briefing_build already reads that database setting for petition links.
-- Idempotent: CREATE OR REPLACE, and the text updates only match the old brand spelling.

update lounge_topics
set body = replace(body, 'Civi', 'Habi'),
    sources = replace(sources::text, 'Civi', 'Habi')::jsonb
where is_seed and (body like '%Civi%' or sources::text like '%Civi%');

update briefing_items set source = 'Habi Petitions' where source = 'Civi Petitions';
update briefing_items set source = 'Habi community event' where source = 'Civi community event';

create or replace function briefing_build(p_user uuid, p_max int default 10) returns int
language plpgsql security definer set search_path = public as $$
declare pr briefing_prefs; n int := 0; d date := (now() at time zone 'Asia/Manila')::date; tk text; begin
  select * into pr from briefing_prefs where user_id = p_user; if pr is null then return 0; end if;
  foreach tk in array pr.topics loop
    if briefing_news_topics(tk) <> '{}' then
      insert into briefing_items (user_id, day, kind, ref_id, topic, title, source, url, summary, summary_is_ai, rank)
      select p_user, d, 'news', ni.id::text, tk, ni.title, ni.source, ni.link,
        coalesce(ni.ai_summary, ni.summary), ni.ai_summary is not null,
        1 + case when exists (select 1 from unnest(ni.regions) r where lower(r) = any(pr.areas)) or exists (select 1 from unnest(pr.areas) a where lower(ni.title) like '%'||a||'%') then 2 else 0 end
          + power(0.5, extract(epoch from now() - coalesce(ni.published_at, ni.fetched_at)) / 3600 / 24)
      from news_items ni where ni.link ~ '^https://' and coalesce(ni.published_at, ni.fetched_at) > now() - interval '36 hours'
        and ni.topics && briefing_news_topics(tk)
      order by 11 desc limit 4 on conflict do nothing;
    end if;
  end loop;
  if 'laws' = any(pr.topics) then
    insert into briefing_items (user_id, day, kind, ref_id, topic, title, source, url, rank)
    select p_user, d, 'law', lr.id::text, 'laws', coalesce(lr.number || ': ', '') || lr.title, lr.source, lr.url, 1.5
    from law_refs lr where lr.url ~ '^https://' and lr.fetched_at > now() - interval '8 days' order by lr.fetched_at desc limit 3 on conflict do nothing;
  end if;
  if 'petitions' = any(pr.topics) then   -- only petitions this user signed
    insert into briefing_items (user_id, day, kind, ref_id, topic, title, source, url, summary, rank)
    select p_user, d, 'petition_update', pu.id::text, 'petitions', 'Update: ' || p.title, 'Habi Petitions', 'https://' || current_setting('app.civi_host', true) || '/#/petitions?id=' || p.id, left(pu.body, 300), 3
    from petition_updates pu join petitions p on p.id = pu.petition_id join petition_signatures s on s.petition_id = p.id and s.user_id = p_user
    where pu.created_at > now() - interval '8 days' and not p.hidden and current_setting('app.civi_host', true) is not null on conflict do nothing;
  end if;
  if 'events' = any(pr.topics) then
    insert into briefing_items (user_id, day, kind, ref_id, topic, title, source, url, rank)
    select p_user, d, 'event', e.id::text, 'events', e.title, 'Habi community event', e.url, 2
    from user_events_public e where e.starts_at between now() and now() + interval '14 days' and e.url ~ '^https://' limit 3 on conflict do nothing;
  end if;
  get diagnostics n = row_count;
  delete from briefing_items where user_id = p_user and day = d and id not in
    (select id from briefing_items where user_id = p_user and day = d order by rank desc limit p_max);
  delete from briefing_items where user_id = p_user and day < d - 30;
  return (select count(*) from briefing_items where user_id = p_user and day = d); end $$;
revoke all on function briefing_build(uuid, int) from public, anon, authenticated;
