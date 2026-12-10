-- Stage 11 / Admin Page Editor Migration 0007: Editable Storefront Page Content
-- Public read for storefront visitors; Admin-only write protected by private.is_admin()

create table if not exists public.site_content (
  key text primary key,
  section text not null,
  label text not null,
  value text not null,
  updated_at timestamptz not null default timezone('utc', now()),
  updated_by uuid references auth.users (id) on delete set null
);

alter table public.site_content enable row level security;

create policy site_content_public_read on public.site_content
  for select to anon, authenticated
  using (true);

create policy site_content_admin_insert on public.site_content
  for insert to authenticated
  with check ((select private.is_admin()));

create policy site_content_admin_update on public.site_content
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy site_content_admin_delete on public.site_content
  for delete to authenticated
  using ((select private.is_admin()));

grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

drop trigger if exists trg_site_content_updated_at on public.site_content;
create trigger trg_site_content_updated_at
  before update on public.site_content
  for each row execute function private.set_updated_at();

insert into public.site_content (key, section, label, value) values
  ('announcement_bar', 'Header', 'Top Announcement Banner', 'Thoughtfully Gifted. Beautifully Remembered. • B2C Personalised Studio & B2B Sublimation Blanks'),
  ('hero_badge', 'Hero', 'Hero Eyebrow Badge', '3D Personalised Gifting & Sublimation Studio'),
  ('hero_title', 'Hero', 'Hero Main Headline', 'Thoughtfully Gifted.'),
  ('hero_title_accent', 'Hero', 'Hero Accent Headline', 'Beautifully Remembered.'),
  ('hero_subtitle', 'Hero', 'Hero Subtitle', 'Preview custom keepsakes in interactive 3D before ordering, or source studio-grade blanks, heat presses, DTF films, and sublimation supplies.'),
  ('corporate_title', 'Corporate', 'Corporate Gifting Headline', 'Bespoke Branded Hampers for Teams, Clients & Milestones'),
  ('corporate_subtitle', 'Corporate', 'Corporate Gifting Subtitle', 'Browse verified 2-in-1, 3-in-1, 4-in-1 gift sets and leather combos ready for custom monogramming, UV printing, and festive presentation packaging.'),
  ('whatsapp_cta_title', 'Contact', 'WhatsApp Concierge Headline', 'Need Custom Artwork Advice or Wholesale Carton Rates?'),
  ('whatsapp_cta_subtitle', 'Contact', 'WhatsApp Concierge Subtitle', 'Chat directly with our studio team on WhatsApp. Share your photo, occasion date, or blank sublimation supply list and receive instant confirmation.'),
  ('studio_hours', 'Contact', 'Studio Operating Hours', 'Monday – Saturday: 10:00 AM to 7:30 PM IST. Same-day digital artwork proofs for orders placed before 4:00 PM.'),
  ('dispatch_info', 'Contact', 'Dispatch Information', 'Protective foam-partitioned packaging for individual gifts and multi-carton B2B sublimation shipments.')
on conflict (key) do nothing;
