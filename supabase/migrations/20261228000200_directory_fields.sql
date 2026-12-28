-- Fields for restaurants imported from the ESR community directory.
-- Imported rows often lack price and hours, so those become optional instead of
-- carrying made-up defaults.

alter table public.restaurants
  alter column price_per_person drop not null,
  alter column price_per_person drop default,
  alter column hours drop not null,
  alter column hours drop default,
  add column if not exists website     text,
  add column if not exists source_urls text[] not null default '{}',
  -- true once a street address has been confirmed from a public listing or by the restaurant
  add column if not exists verified    boolean not null default false;
