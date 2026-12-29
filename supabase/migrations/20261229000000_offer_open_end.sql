-- Offers may run with no end date (null = until the restaurant or admin ends it).
alter table public.offers alter column end_date drop not null;

create or replace function public.offer_is_live(o public.offers) returns boolean
language sql stable as $$
  select o.status = 'active'
     and o.start_date <= (now() at time zone 'Asia/Karachi')::date
     and (o.end_date is null or o.end_date >= (now() at time zone 'Asia/Karachi')::date);
$$;
