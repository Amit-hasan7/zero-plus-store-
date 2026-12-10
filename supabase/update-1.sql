-- Run ONCE in Supabase → SQL Editor, AFTER schema.sql (adds banners, coupon check, reviewer names).
create table if not exists banners (
  id uuid primary key default gen_random_uuid(), image_url text not null, title text, link text,
  sort int default 0, is_active boolean default true, created_at timestamptz default now());
alter table banners enable row level security;
create policy "read banners" on banners for select using (is_active or is_admin());
create policy "admin banners" on banners for all using (is_admin()) with check (is_admin());

alter table reviews add column if not exists reviewer_name text check (length(reviewer_name) <= 80);
create policy "admin reviews delete" on reviews for delete using (is_admin());

-- lets the cart show the discount before ordering (place_order still re-checks it)
create or replace function check_coupon(p_code text, p_subtotal int) returns int
language sql stable security definer set search_path = public as $$
  select percent from coupons where code = upper(trim(p_code)) and active
    and (expires_at is null or expires_at > now()) and p_subtotal >= min_subtotal $$;
revoke all on function check_coupon(text,int) from public, anon;
grant execute on function check_coupon(text,int) to authenticated;
