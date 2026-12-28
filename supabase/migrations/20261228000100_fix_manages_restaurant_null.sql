-- manages_restaurant() could return NULL for non-staff users (NULL = uuid comparison), and
-- "NOT NULL" is NULL in SQL, which let RPC ownership checks such as verify_voucher() fall through.
-- Always return a strict boolean.
create or replace function public.manages_restaurant(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(rid is not null and (public.is_admin() or rid = public.my_restaurant_id()), false);
$$;
