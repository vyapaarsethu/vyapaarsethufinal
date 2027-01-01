-- Replace ADMIN_EMAIL_HERE with the exact email address used for the Supabase Admin user.
-- Run this in Supabase SQL Editor after replacing the placeholder.
drop policy if exists "Authenticated admin can insert" on public.businesses;
drop policy if exists "Authenticated admin can update" on public.businesses;
drop policy if exists "Authenticated admin can delete" on public.businesses;

create policy "Only named admin can insert businesses"
on public.businesses for insert to authenticated
with check ((auth.jwt() ->> 'email') = 'ADMIN_EMAIL_HERE');

create policy "Only named admin can update businesses"
on public.businesses for update to authenticated
using ((auth.jwt() ->> 'email') = 'ADMIN_EMAIL_HERE')
with check ((auth.jwt() ->> 'email') = 'ADMIN_EMAIL_HERE');

create policy "Only named admin can delete businesses"
on public.businesses for delete to authenticated
using ((auth.jwt() ->> 'email') = 'ADMIN_EMAIL_HERE');
