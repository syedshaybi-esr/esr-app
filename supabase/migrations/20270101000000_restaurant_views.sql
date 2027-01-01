-- Restaurants a signed-in diner has opened, newest first. Powers "Recently viewed" and
-- "For you" in the Foodie feed so they follow the diner across devices.
create table if not exists public.restaurant_views (
  user_id        uuid not null references auth.users (id) on delete cascade,
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  viewed_at      timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

create index if not exists restaurant_views_recent on public.restaurant_views (user_id, viewed_at desc);

alter table public.restaurant_views enable row level security;

drop policy if exists "views: own" on public.restaurant_views;
create policy "views: own" on public.restaurant_views
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.restaurant_views to authenticated;
grant all on public.restaurant_views to service_role;
