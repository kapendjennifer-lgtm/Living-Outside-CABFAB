-- The companies in Caballero Fabriek. Change these to the real ones, then run this in
-- Supabase > SQL Editor. join_code is the "CabFab code" people type once in the app.
-- email_domain is optional: anyone who signs in with that work email joins automatically.
-- Adding a company later? Run one more insert line like these.
insert into public.companies (name, join_code, email_domain) values
  ('Fabrik Studio', 'FABRIK', null),
  ('Studio Noord',  'NOORD',  null),
  ('Maker Lab',     'MAKER',  null),
  ('Verve Design',  'VERVE',  null),
  ('Bakkerij Co',   'BAKKER', null),
  ('Atelier Zuid',  'ZUID',   null);
