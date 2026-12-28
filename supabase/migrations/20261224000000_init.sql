-- ESR · Eat Sleep Repeat — core schema
-- Shared by the diner app, the restaurant portal (this repo) and the admin app (separate repo).
--
-- Access model
--   * Every auth user gets a row in public.profiles (trigger on auth.users).
--   * profiles.role is 'diner' or 'admin'. Admins are promoted manually / by the admin app.
--   * Restaurant access is granted by the admin app inserting a row into public.restaurant_staff
--     (email + restaurant_id). Whoever signs in with that email (magic link) can use the
--     restaurant portal for that restaurant while the row's status is 'active'.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  phone       text,
  avatar_url  text,
  role        text not null default 'diner' check (role in ('diner', 'admin')),
  status      text not null default 'active' check (status in ('active', 'suspended')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.restaurants (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  city              text not null,
  area              text not null,
  address           text not null,
  lat               double precision check (lat between -90 and 90),
  lng               double precision check (lng between -180 and 180),
  phone             text not null default '',
  email             text,
  description       text not null default '',
  price_per_person  integer not null default 1500 check (price_per_person >= 0),
  hours             text not null default '12:00–00:00',
  amenities         text not null default '',
  categories        text[] not null default '{}',
  images            text[] not null default '{}',
  status            text not null default 'active' check (status in ('active', 'inactive')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.restaurant_staff (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  email          text not null,
  full_name      text not null default '',
  phone          text,
  status         text not null default 'active' check (status in ('active', 'suspended')),
  user_id        uuid references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index restaurant_staff_email_key on public.restaurant_staff (lower(email));
create index restaurant_staff_restaurant_idx on public.restaurant_staff (restaurant_id);

create table public.offers (
  id                uuid primary key default gen_random_uuid(),
  restaurant_id     uuid not null references public.restaurants (id) on delete cascade,
  title             text not null,
  discount_percent  integer not null check (discount_percent between 1 and 90),
  min_bill          integer not null default 0 check (min_bill >= 0),
  max_discount      integer not null check (max_discount >= 1),
  start_date        date not null default current_date,
  end_date          date not null,
  available_days    text not null default 'Every day',
  terms             text not null default '',
  status            text not null default 'active' check (status in ('active', 'paused')),
  published_at      timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (end_date >= start_date)
);
create index offers_restaurant_idx on public.offers (restaurant_id);

create table public.menu_items (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  name           text not null check (char_length(name) <= 100),
  category       text not null check (char_length(category) <= 60),
  price          integer not null check (price >= 0),
  photo_url      text,
  description    text check (char_length(description) <= 400),
  available      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index menu_items_restaurant_idx on public.menu_items (restaurant_id);

create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  user_id        uuid references auth.users (id) on delete set null,
  offer_id       uuid references public.offers (id) on delete set null,
  author_name    text not null default 'Diner',
  rating         numeric(2,1) not null check (rating between 1 and 5),
  body           text not null check (char_length(body) >= 10),
  reply          text,
  replied_at     timestamptz,
  status         text not null default 'published' check (status in ('published', 'hidden')),
  created_at     timestamptz not null default now()
);
create index reviews_restaurant_idx on public.reviews (restaurant_id, created_at desc);
create index reviews_user_idx on public.reviews (user_id);

create table public.vouchers (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique,
  user_id           uuid references auth.users (id) on delete set null,
  restaurant_id     uuid not null references public.restaurants (id) on delete cascade,
  offer_id          uuid references public.offers (id) on delete set null,
  review_id         uuid references public.reviews (id) on delete set null,
  diner_name        text not null default 'Diner',
  -- 'awaiting' vouchers whose expires_at has passed are treated as expired (see voucher_status()).
  status            text not null default 'awaiting' check (status in ('awaiting', 'verified', 'expired')),
  discount_percent  integer not null,
  max_discount      integer not null,
  min_bill          integer not null default 0,
  bill_amount       integer,
  saving            integer,
  issued_at         timestamptz not null default now(),
  expires_at        timestamptz not null default now() + interval '1 hour',
  verified_at       timestamptz,
  verified_by       uuid references auth.users (id) on delete set null
);
create index vouchers_user_idx on public.vouchers (user_id, issued_at desc);
create index vouchers_restaurant_idx on public.vouchers (restaurant_id, issued_at desc);

create table public.saved_restaurants (
  user_id        uuid not null references auth.users (id) on delete cascade,
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  created_at     timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger restaurants_touch before update on public.restaurants for each row execute function public.touch_updated_at();
create trigger restaurant_staff_touch before update on public.restaurant_staff for each row execute function public.touch_updated_at();
create trigger offers_touch before update on public.offers for each row execute function public.touch_updated_at();
create trigger menu_items_touch before update on public.menu_items for each row execute function public.touch_updated_at();

-- Normalise staff emails so lookups are case-insensitive.
create or replace function public.normalise_staff_email() returns trigger
language plpgsql as $$
begin
  new.email := lower(trim(new.email));
  return new;
end $$;
create trigger restaurant_staff_email before insert or update of email on public.restaurant_staff
  for each row execute function public.normalise_staff_email();

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so they can be used inside RLS policies)
-- ---------------------------------------------------------------------------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

-- The restaurant the signed-in user may manage, or null.
create or replace function public.my_restaurant_id() returns uuid
language sql stable security definer set search_path = public as $$
  select s.restaurant_id from public.restaurant_staff s
  where s.email = lower(coalesce(auth.jwt() ->> 'email', ''))
    and s.status = 'active'
  limit 1;
$$;

create or replace function public.manages_restaurant(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select rid is not null and (public.is_admin() or rid = public.my_restaurant_id());
$$;

create or replace function public.offer_is_live(o public.offers) returns boolean
language sql stable as $$
  select o.status = 'active'
     and o.start_date <= (now() at time zone 'Asia/Karachi')::date
     and o.end_date   >= (now() at time zone 'Asia/Karachi')::date;
$$;

-- ---------------------------------------------------------------------------
-- New auth user → profile; link any pre-registered restaurant staff row.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  update public.restaurant_staff
     set user_id = new.id
   where email = lower(coalesce(new.email, '')) and user_id is null;

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Diners may edit their name/phone, never their role or status.
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.role() = 'authenticated' then
    new.role := old.role;
    new.status := old.status;
    new.email := old.email;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Restaurant staff may only change the reply on a review, never the review itself.
create or replace function public.guard_review_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.role() = 'authenticated' then
    new.restaurant_id := old.restaurant_id;
    new.user_id := old.user_id;
    new.offer_id := old.offer_id;
    new.author_name := old.author_name;
    new.rating := old.rating;
    new.body := old.body;
    new.status := old.status;
    new.created_at := old.created_at;
    if new.reply is distinct from old.reply then
      new.replied_at := now();
    end if;
  end if;
  return new;
end $$;
create trigger reviews_guard before update on public.reviews
  for each row execute function public.guard_review_update();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles          enable row level security;
alter table public.restaurants       enable row level security;
alter table public.restaurant_staff  enable row level security;
alter table public.offers            enable row level security;
alter table public.menu_items        enable row level security;
alter table public.reviews           enable row level security;
alter table public.vouchers          enable row level security;
alter table public.saved_restaurants enable row level security;

-- profiles
create policy "profiles: read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles: update own or admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

-- restaurants
create policy "restaurants: public read active" on public.restaurants
  for select using (status = 'active' or public.manages_restaurant(id));
create policy "restaurants: admin insert" on public.restaurants
  for insert with check (public.is_admin());
create policy "restaurants: staff or admin update" on public.restaurants
  for update using (public.manages_restaurant(id)) with check (public.manages_restaurant(id));
create policy "restaurants: admin delete" on public.restaurants
  for delete using (public.is_admin());

-- restaurant_staff (managed by the admin app)
create policy "staff: read own row or admin" on public.restaurant_staff
  for select using (public.is_admin() or email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "staff: admin write" on public.restaurant_staff
  for all using (public.is_admin()) with check (public.is_admin());

-- offers
create policy "offers: public read" on public.offers
  for select using (
    public.manages_restaurant(restaurant_id)
    or exists (select 1 from public.restaurants r where r.id = restaurant_id and r.status = 'active')
  );
create policy "offers: staff or admin write" on public.offers
  for all using (public.manages_restaurant(restaurant_id))
  with check (public.manages_restaurant(restaurant_id));

-- menu items
create policy "menu: public read available" on public.menu_items
  for select using (available or public.manages_restaurant(restaurant_id));
create policy "menu: staff or admin write" on public.menu_items
  for all using (public.manages_restaurant(restaurant_id))
  with check (public.manages_restaurant(restaurant_id));

-- reviews (inserted only through claim_offer())
create policy "reviews: public read published" on public.reviews
  for select using (status = 'published' or user_id = auth.uid() or public.manages_restaurant(restaurant_id));
create policy "reviews: staff reply" on public.reviews
  for update using (public.manages_restaurant(restaurant_id))
  with check (public.manages_restaurant(restaurant_id));

-- vouchers (inserted / verified only through RPCs)
create policy "vouchers: diner own, staff own restaurant" on public.vouchers
  for select using (user_id = auth.uid() or public.manages_restaurant(restaurant_id));

-- saved restaurants
create policy "saved: own" on public.saved_restaurants
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Diner submits a review for an offer and receives a voucher code.
create or replace function public.claim_offer(p_offer_id uuid, p_rating integer, p_body text)
returns public.vouchers
language plpgsql security definer set search_path = public as $$
declare
  v_offer   public.offers;
  v_profile public.profiles;
  v_review  public.reviews;
  v_voucher public.vouchers;
  v_code    text;
begin
  if auth.uid() is null then
    raise exception 'Sign in as a diner to avail a discount.' using errcode = '42501';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile.status = 'suspended' then
    raise exception 'This account is suspended. Contact ESR.' using errcode = '42501';
  end if;

  select o.* into v_offer from public.offers o
    join public.restaurants r on r.id = o.restaurant_id
   where o.id = p_offer_id and r.status = 'active';
  if v_offer.id is null or not public.offer_is_live(v_offer) then
    raise exception 'This offer is not available.';
  end if;

  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Choose an overall rating.';
  end if;
  if char_length(trim(coalesce(p_body, ''))) < 10 then
    raise exception 'Tell other diners a little more (at least 10 characters).';
  end if;

  if exists (
    select 1 from public.vouchers
     where user_id = auth.uid() and offer_id = p_offer_id
       and status = 'awaiting' and expires_at > now()
  ) then
    raise exception 'You already have an active code for this offer. Open My discounts to show it.';
  end if;

  insert into public.reviews (restaurant_id, user_id, offer_id, author_name, rating, body)
  values (v_offer.restaurant_id, auth.uid(), v_offer.id,
          coalesce(nullif(trim(v_profile.full_name), ''), 'Diner'), p_rating, trim(p_body))
  returning * into v_review;

  loop
    v_code := 'ESR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.vouchers where code = v_code);
  end loop;

  insert into public.vouchers (code, user_id, restaurant_id, offer_id, review_id, diner_name,
                               discount_percent, max_discount, min_bill)
  values (v_code, auth.uid(), v_offer.restaurant_id, v_offer.id, v_review.id, v_review.author_name,
          v_offer.discount_percent, v_offer.max_discount, v_offer.min_bill)
  returning * into v_voucher;

  return v_voucher;
end $$;

-- Restaurant staff look up a code for their restaurant.
create or replace function public.lookup_voucher(p_code text)
returns table (
  id uuid, code text, diner_name text, restaurant_id uuid, restaurant_name text,
  status text, discount_percent integer, max_discount integer, min_bill integer,
  issued_at timestamptz, expires_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select v.id, v.code, v.diner_name, v.restaurant_id, r.name,
         case when v.status = 'awaiting' and v.expires_at <= now() then 'expired' else v.status end,
         v.discount_percent, v.max_discount, v.min_bill, v.issued_at, v.expires_at
    from public.vouchers v
    join public.restaurants r on r.id = v.restaurant_id
   where v.code = upper(trim(p_code))
     and public.manages_restaurant(v.restaurant_id);
$$;

-- Restaurant staff record the bill and mark the voucher used.
create or replace function public.verify_voucher(p_voucher_id uuid, p_bill integer)
returns public.vouchers
language plpgsql security definer set search_path = public as $$
declare
  v public.vouchers;
begin
  select * into v from public.vouchers where id = p_voucher_id for update;
  if v.id is null or not public.manages_restaurant(v.restaurant_id) then
    raise exception 'Code not found for your restaurant.';
  end if;
  if v.status = 'verified' then
    raise exception 'This code was already verified. It cannot be used again.';
  end if;
  if v.status <> 'awaiting' or v.expires_at <= now() then
    raise exception 'This code has expired. Ask the diner to start a new claim.';
  end if;
  if p_bill is null or p_bill < greatest(1, v.min_bill) then
    raise exception 'The bill must be at least PKR %.', greatest(1, v.min_bill);
  end if;

  update public.vouchers
     set status = 'verified',
         bill_amount = p_bill,
         saving = round(least(p_bill * v.discount_percent / 100.0, v.max_discount)),
         verified_at = now(),
         verified_by = auth.uid()
   where id = v.id
  returning * into v;
  return v;
end $$;

-- Lets the business login check an email before sending a magic link.
-- Only callable with the service role (used server-side).
create or replace function public.is_active_staff_email(p_email text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.restaurant_staff s
      join public.restaurants r on r.id = s.restaurant_id
     where s.email = lower(trim(p_email)) and s.status = 'active'
  );
$$;

revoke all on function public.claim_offer(uuid, integer, text) from public, anon;
revoke all on function public.lookup_voucher(text) from public, anon;
revoke all on function public.verify_voucher(uuid, integer) from public, anon;
revoke all on function public.is_active_staff_email(text) from public, anon, authenticated;
grant execute on function public.claim_offer(uuid, integer, text) to authenticated;
grant execute on function public.lookup_voucher(text) to authenticated;
grant execute on function public.verify_voucher(uuid, integer) to authenticated;
grant execute on function public.is_active_staff_email(text) to service_role;

-- ---------------------------------------------------------------------------
-- Storage: public bucket for restaurant and dish photos.
-- Objects live under "<restaurant_id>/...", writable by that restaurant's staff and admins.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('restaurant-images', 'restaurant-images', true, 1048576,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "restaurant images: public read" on storage.objects
  for select using (bucket_id = 'restaurant-images');
create policy "restaurant images: staff upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'restaurant-images'
    and public.manages_restaurant(((storage.foldername(name))[1])::uuid)
  );
create policy "restaurant images: staff delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'restaurant-images'
    and public.manages_restaurant(((storage.foldername(name))[1])::uuid)
  );
