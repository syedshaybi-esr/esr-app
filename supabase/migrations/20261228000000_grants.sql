-- This project does not auto-grant table privileges to the API roles, so grant them explicitly.
-- Row Level Security (see the init migration) still decides which rows each user can touch.

grant usage on schema public to anon, authenticated, service_role;

-- Public, read-only browsing for signed-out visitors.
grant select on public.restaurants, public.offers, public.menu_items, public.reviews to anon;

-- Signed-in users: RLS policies restrict rows; vouchers and reviews are only created via RPCs.
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, delete on public.vouchers from authenticated;
revoke update on public.vouchers from authenticated;
revoke insert, delete on public.reviews from authenticated;

-- Server-side (service role) and the admin app.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

-- Keep future tables consistent.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
