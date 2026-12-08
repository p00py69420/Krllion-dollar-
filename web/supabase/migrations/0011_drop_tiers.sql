-- PROPOSED, NOT APPLIED. Run only after the owner says yes.
-- Removes the old tier data (Note / Letter / Garden / Heirloom). The app no longer reads any of these columns.
-- The templates table itself stays because drafts.template_id and orders.template_id still reference it.

alter table public.templates
  drop column if exists price_mnt,
  drop column if exists max_chars,
  drop column if exists max_moments,
  drop column if exists features,
  drop column if exists occasions,
  drop column if exists tagline_mn,
  drop column if exists tagline_en;

-- One price for every keepsake shape now lives in settings (keepsake_letter_price_mnt).
alter table public.keepsake_products drop column if exists price_mnt;
