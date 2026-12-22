-- Bozor: хранилище. Таблицы закрыты полностью (RLS без политик), наружу только функции в конце файла.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table channels (
  c text primary key, cat text not null, depth int not null default 45, active boolean not null default true,
  cursor bigint, swept boolean not null default false, checked_at timestamptz, posts int, error text
);
create table listings (
  id text primary key, channel text not null, n bigint not null, cat text not null, title text, model text, year int, km int,
  price numeric, som bigint, sold boolean not null default false, got numeric, region text, date timestamptz not null, views int,
  photos text[] not null default '{}', attrs jsonb not null default '{}', text text,
  status text not null default 'live' check (status in ('live', 'review', 'hidden')), seen_at timestamptz not null default now()
);
create index on listings (channel, n);
create index on listings (date) where not sold;
create index on listings (model, got) where got is not null;
create table contacts (id text primary key references listings on delete cascade, phone text, nick text, token uuid);
create table reveals (id text not null, who text not null, at timestamptz not null default now());
create index on reveals (who, at);
create table reports (id text not null, who text not null, reason text, at timestamptz not null default now(), primary key (id, who));
create table runs (at timestamptz not null default now(), channel text, pages int, posts int, saved int, closed int, error text);
create table store (k text primary key, v jsonb not null, at timestamptz not null default now());
insert into store values ('rate', '12058');

alter table channels enable row level security; alter table listings enable row level security; alter table contacts enable row level security;
alter table reveals enable row level security; alter table reports enable row level security; alter table runs enable row level security; alter table store enable row level security;

select vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'cron_key');
select vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'salt');

-- Служебное: доступно только сборщику (service_role) ------------------------------------------------
create function cron_key() returns text language sql stable security definer set search_path = '' as
$$ select decrypted_secret from vault.decrypted_secrets where name = 'cron_key' $$;

-- Берёт каналы, которые дольше всех не проверяли, и сразу отмечает их занятыми. Непройденная история идёт первой.
create function next_channels(k int) returns setof channels language sql security definer set search_path = '' as $$
  update public.channels set checked_at = now() where c in (
    select c from public.channels where active order by swept and checked_at > now() - interval '20 minutes', checked_at nulls first limit k for update skip locked) returning * $$;

-- Страница канала прочитана: что было в базе в этом диапазоне, но пропало или перестало быть объявлением, снимаем.
create function close_missing(ch text, lo bigint, hi bigint, alive text[]) returns int language sql security definer set search_path = '' as $$
  with u as (update public.listings set sold = true where channel = ch and n between lo and hi and not sold and id <> all (alive) returning 1) select count(*)::int from u $$;

-- Готовый каталог одним куском: приложение фильтрует у себя.
-- ponytail: до ~10 тыс. объявлений этого хватает; дальше нужен серверный поиск с постраничной выдачей.
create function refresh() returns void language plpgsql security definer set search_path = '' as $$
declare s jsonb; l jsonb;
begin
  create temp table sale on commit drop as
    select distinct on (x.model, x.year, x.got, x.km, x.region, x.date::date) x.* from public.listings x
    where x.cat = 'auto' and x.model is not null and x.got is not null and x.date > now() - interval '200 days'
      and not (x.price is null and exists (select 1 from public.listings y where y.cat = 'auto' and y.model = x.model and y.got = x.got and y.price is not null
        and (y.year = x.year or x.year is null) and abs(extract(epoch from y.date - x.date)) < 14 * 86400));
  create temp table med on commit drop as
    select model, year, count(*) k, percentile_cont(.5) within group (order by got) m from sale group by 1, 2;
  delete from sale s using med where s.model = med.model and s.year is not distinct from med.year and med.k >= 3 and s.got not between med.m * .65 and med.m * 1.5;
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('model', model, 'year', year, 'km', km, 'price', price, 'got', got, 'region', region, 'date', date)) order by date desc), '[]') into s from sale;

  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', id, 'cat', cat, 'title', title, 'model', model, 'year', year, 'km', km, 'price', price, 'som', som,
      'region', region, 'date', date, 'views', views, 'photos', photos[1:case when cat in ('auto', 'truck') then 2 else 1 end], 'a', attrs)) order by date desc), '[]') into l
  from (
    -- один продавец повторяет одно и то же в нескольких каналах: оставляем свежее
    select distinct on (coalesce(c.phone, c.nick, x.id), x.cat, x.title, x.year, x.attrs ->> 'mem', x.attrs ->> 'rooms', case when x.cat in ('auto', 'truck') then 0 else x.price end) x.*
    from public.listings x left join public.contacts c using (id) left join med on med.model = x.model and med.year = x.year
    where not x.sold and x.status = 'live' and x.date > now() - interval '45 days'
      and not (x.cat = 'auto' and coalesce(med.k, 0) >= 5 and x.price < med.m * .6) -- это взнос, а не цена
    order by coalesce(c.phone, c.nick, x.id), x.cat, x.title, x.year, x.attrs ->> 'mem', x.attrs ->> 'rooms', case when x.cat in ('auto', 'truck') then 0 else x.price end, x.date desc) q;

  insert into public.store values ('catalog', jsonb_build_object('live', l, 'sales', s, 'rate', (select v from public.store where k = 'rate'), 'updated', now()), now())
    on conflict (k) do update set v = excluded.v, at = excluded.at;
  drop table sale; drop table med;
end $$;

create function cleanup() returns void language sql security definer set search_path = '' as $$
  delete from public.contacts c using public.listings l where l.id = c.id and l.sold and c.token is null;
  delete from public.listings where date < now() - interval '60 days' and (cat <> 'auto' or got is null or date < now() - interval '210 days') and channel <> 'own';
  delete from public.reveals where at < now() - interval '90 days';
  delete from public.runs where at < now() - interval '14 days' $$;

-- Открытые функции приложения -------------------------------------------------------------------------
create function who() returns text language sql stable security definer set search_path = '' as $$
  select encode(extensions.digest(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '?')
    || (select decrypted_secret from vault.decrypted_secrets where name = 'salt'), 'sha256'), 'hex')
  from (select current_setting('request.headers', true)::jsonb h) q $$;

-- Телефон держит каталог у себя 5 минут: трафик базы на бесплатном тарифе ограничен.
create function catalog() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform set_config('response.headers', '[{"Cache-Control": "private, max-age=300"}]', true);
  return (select v from public.store where k = 'catalog');
end $$;

create function details(p_id text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('text', text, 'photos', photos, 'sold', sold, 'tel', exists (select 1 from public.contacts c where c.id = l.id and (phone is not null or nick is not null)))
  from public.listings l where id = p_id and status = 'live' $$;

-- Номер выдаём по одному, по нажатию, не больше 40 разных в час с одного адреса; после продажи не выдаём.
create function contact(p_id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w text := public.who(); r jsonb;
begin
  if (select count(distinct id) from public.reveals where who = w and at > now() - interval '1 hour') >= 40 then return '{"error":"limit"}'; end if;
  select jsonb_build_object('phone', c.phone, 'nick', c.nick) into r from public.contacts c join public.listings l using (id) where c.id = p_id and not l.sold and l.status = 'live';
  if r is not null then insert into public.reveals values (p_id, w); end if;
  return coalesce(r, '{"error":"gone"}');
end $$;

-- Жалоба. Три разных человека или просьба владельца номера: объявление скрыто до проверки.
create function report(p_id text, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reports where who = public.who() and at > now() - interval '1 day') >= 20 then return; end if;
  insert into public.reports values (p_id, public.who(), left(p_reason, 40)) on conflict do nothing;
  if p_reason = 'mine' or (select count(*) from public.reports where id = p_id) >= 3 then update public.listings set status = 'hidden' where id = p_id; end if;
end $$;

-- Свои объявления: ключ хранится только у продавца.
create function own_state(p_id text, p_token uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('status', l.status, 'sold', l.sold, 'reveals', (select count(distinct who) from public.reveals r where r.id = l.id))
  from public.listings l join public.contacts c using (id) where l.id = p_id and c.token = p_token $$;
create function own_close(p_id text, p_token uuid) returns void language sql security definer set search_path = '' as
$$ update public.listings l set sold = true from public.contacts c where c.id = l.id and l.id = p_id and c.token = p_token $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function catalog(), details(text), contact(text), report(text, text), own_state(text, uuid), own_close(text, uuid) to anon;
grant execute on all functions in schema public to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos', 'photos', true, 1500000, '{image/jpeg}');

-- Расписание. Пока история каналов не пройдена, раз в минуту, потом раз в две. Адрес проекта подставить свой.
-- select cron.schedule('collect', '* * * * *', $c$ select net.http_post(url := 'https://<проект>.supabase.co/functions/v1/collect',
--   headers := jsonb_build_object('x-key', public.cron_key()), body := '{}'::jsonb, timeout_milliseconds := 60000)
--   where extract(minute from now())::int % 2 = 0 or exists (select 1 from public.channels where active and not swept) $c$);
-- select cron.schedule('cleanup', '17 22 * * *', 'select public.cleanup()');
