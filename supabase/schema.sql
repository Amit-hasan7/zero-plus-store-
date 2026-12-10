-- Zero Plus store — run this whole file once in Supabase → SQL Editor.
-- Security model: every table has Row Level Security (RLS). The browser can only do what a policy allows.
-- Orders are created ONLY through place_order() which recomputes prices/stock on the server.

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz default now());
create table brands (id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null, description text, logo_url text);
create table categories (id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null);
create table subcategories (id uuid primary key default gen_random_uuid(), category_id uuid not null references categories(id) on delete cascade, name text not null, unique(category_id,name));
create table products (
  id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, description text,
  brand_id uuid references brands(id), category_id uuid references categories(id), subcategory_id uuid references subcategories(id),
  price int not null check (price > 0), original_price int not null default 0,
  is_new boolean default false, is_best boolean default false, is_active boolean default true, created_at timestamptz default now());
create table product_images (id uuid primary key default gen_random_uuid(), product_id uuid not null references products(id) on delete cascade, url text not null, color text, sort int default 0);
create table product_variants (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references products(id) on delete cascade,
  size text not null, color text not null, color_hex text default '#000000', sku text unique not null,
  stock int not null default 0 check (stock >= 0), unique(product_id,color,size));
create table addresses (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, label text, address text not null, district text not null);
create table wishlists (user_id uuid references auth.users(id) on delete cascade, product_id uuid references products(id) on delete cascade, primary key(user_id,product_id));
create table coupons (code text primary key, percent int not null check (percent between 1 and 90), min_subtotal int default 0, active boolean default true, expires_at timestamptz);
create table orders (
  id uuid primary key default gen_random_uuid(), order_no text unique not null, user_id uuid not null references auth.users(id),
  customer_name text not null, phone text not null, address text not null, district text not null,
  subtotal int not null, delivery_fee int not null, discount int not null default 0, total int not null,
  status text not null default 'pending' check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  payment_method text not null, created_at timestamptz default now());
-- snapshot columns: later product edits never change old orders
create table order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null, brand text, size text, color text, unit_price int not null, quantity int not null check (quantity > 0));
create table payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders(id) on delete cascade,
  method text not null check (method in ('cod','bkash')), status text not null default 'unpaid' check (status in ('unpaid','paid','failed')),
  amount int not null, trx_id text, created_at timestamptz default now());
create unique index payments_trx_unique on payments(trx_id) where trx_id is not null;  -- a TrxID can't be reused
create table reviews (id uuid primary key default gen_random_uuid(), product_id uuid not null references products(id) on delete cascade, user_id uuid not null references auth.users(id), rating int not null check (rating between 1 and 5), body text check (length(body) <= 1000), approved boolean default false, created_at timestamptz default now());
create index on products(category_id); create index on product_variants(product_id); create index on orders(user_id); create index on order_items(order_id);

-- ---------- helpers ----------
create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, full_name, phone) values (new.id, left(new.raw_user_meta_data->>'full_name',80), left(new.raw_user_meta_data->>'phone',20));
  return new;  -- role is ALWAYS 'customer' here
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- nobody can promote themselves; promote admins from the SQL editor only (auth.uid() is null there)
create or replace function protect_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not is_admin() then raise exception 'not allowed'; end if;
  return new;
end $$;
create trigger profiles_protect_role before update on profiles for each row execute function protect_role();

-- ---------- RLS ----------
do $$ declare t text; begin
  foreach t in array array['profiles','brands','categories','subcategories','products','product_images','product_variants','addresses','wishlists','coupons','orders','order_items','payments','reviews']
  loop execute format('alter table %I enable row level security', t); end loop; end $$;

-- public catalogue (read) / admin (write)
create policy "read brands" on brands for select using (true);
create policy "read categories" on categories for select using (true);
create policy "read subcategories" on subcategories for select using (true);
create policy "read products" on products for select using (is_active or is_admin());
create policy "read images" on product_images for select using (true);
create policy "read variants" on product_variants for select using (true);
create policy "admin brands" on brands for all using (is_admin()) with check (is_admin());
create policy "admin categories" on categories for all using (is_admin()) with check (is_admin());
create policy "admin subcategories" on subcategories for all using (is_admin()) with check (is_admin());
create policy "admin products" on products for all using (is_admin()) with check (is_admin());
create policy "admin images" on product_images for all using (is_admin()) with check (is_admin());
create policy "admin variants" on product_variants for all using (is_admin()) with check (is_admin());
create policy "admin coupons" on coupons for all using (is_admin()) with check (is_admin());
-- customers
create policy "own profile read" on profiles for select using (id = auth.uid() or is_admin());
create policy "own profile update" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "own addresses" on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own wishlist" on wishlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own orders read" on orders for select using (user_id = auth.uid() or is_admin());
create policy "admin orders update" on orders for update using (is_admin()) with check (is_admin());   -- no INSERT policy: only place_order()
create policy "own items read" on order_items for select using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));
create policy "own payments read" on payments for select using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));
create policy "admin payments update" on payments for update using (is_admin()) with check (is_admin());
create policy "read approved reviews" on reviews for select using (approved or user_id = auth.uid() or is_admin());
create policy "write own review" on reviews for insert with check (user_id = auth.uid() and approved = false);
create policy "admin reviews" on reviews for update using (is_admin()) with check (is_admin());

-- ---------- order placement (server-side prices, stock locking) ----------
create or replace function place_order(p_items jsonb, p_name text, p_phone text, p_address text, p_district text, p_payment text, p_trx text default null, p_coupon text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it jsonb; v record; q int; sub int := 0; fee int; disc int := 0; pct int; oid uuid := gen_random_uuid(); ono text;
begin
  if uid is null then raise exception 'Please log in first.'; end if;
  if p_payment not in ('cod','bkash') then raise exception 'Invalid payment method.'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(p_name) > 80 then raise exception 'Invalid name.'; end if;
  if p_phone !~ '^01[3-9][0-9]{8}$' then raise exception 'Invalid phone number.'; end if;
  if length(trim(coalesce(p_address,''))) < 8 or length(p_address) > 300 then raise exception 'Invalid address.'; end if;
  if p_payment = 'bkash' and coalesce(p_trx,'') !~ '^[A-Za-z0-9]{8,12}$' then raise exception 'Invalid bKash TrxID.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then raise exception 'Invalid cart.'; end if;
  if (select count(*) from orders where user_id = uid and created_at > now() - interval '1 hour') >= 5 then raise exception 'Too many orders. Please try later.'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    q := (it->>'qty')::int;
    if q is null or q < 1 or q > 10 then raise exception 'Invalid quantity.'; end if;
    select pv.id, pv.stock, p.price into v from product_variants pv join products p on p.id = pv.product_id
      where pv.id = (it->>'variant_id')::uuid and p.is_active for update of pv;
    if not found then raise exception 'An item is no longer available.'; end if;
    if v.stock < q then raise exception 'Not enough stock for one of the items.'; end if;
    sub := sub + v.price * q;
  end loop;

  fee := case when sub >= 3000 then 0 when p_district = 'Dhaka' then 70 else 120 end;
  if p_coupon is not null then
    select percent into pct from coupons where code = upper(trim(p_coupon)) and active and (expires_at is null or expires_at > now()) and sub >= min_subtotal;
    if pct is null then raise exception 'Invalid coupon.'; end if;
    disc := sub * pct / 100;
  end if;
  ono := 'ZP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  insert into orders(id,order_no,user_id,customer_name,phone,address,district,subtotal,delivery_fee,discount,total,payment_method)
    values (oid,ono,uid,trim(p_name),p_phone,trim(p_address),p_district,sub,fee,disc,sub+fee-disc,p_payment);
  for it in select * from jsonb_array_elements(p_items) loop
    q := (it->>'qty')::int;
    update product_variants set stock = stock - q where id = (it->>'variant_id')::uuid and stock >= q;
    if not found then raise exception 'Not enough stock.'; end if;
    insert into order_items(order_id,variant_id,product_name,brand,size,color,unit_price,quantity)
      select oid, pv.id, p.name, b.name, pv.size, pv.color, p.price, q from product_variants pv join products p on p.id=pv.product_id left join brands b on b.id=p.brand_id where pv.id=(it->>'variant_id')::uuid;
  end loop;
  insert into payments(order_id,method,amount,trx_id) values (oid,p_payment,sub+fee-disc,nullif(trim(p_trx),''));
  return jsonb_build_object('order_id',oid,'order_no',ono,'total',sub+fee-disc);
end $$;
revoke all on function place_order(jsonb,text,text,text,text,text,text,text) from public, anon;
grant execute on function place_order(jsonb,text,text,text,text,text,text,text) to authenticated;

-- ---------- image storage ----------
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
  values ('product-images','product-images',true,3145728,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy "public read product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "admin upload product images" on storage.objects for insert with check (bucket_id = 'product-images' and is_admin());
create policy "admin update product images" on storage.objects for update using (bucket_id = 'product-images' and is_admin());
create policy "admin delete product images" on storage.objects for delete using (bucket_id = 'product-images' and is_admin());

-- ---------- API grants ----------
-- Tables created by the SQL editor role (postgres) do NOT inherit the grants that
-- dashboard-created tables get, so grant them explicitly. RLS still restricts rows.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
-- trigger-only functions should not be callable through the API
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.protect_role() from public, anon, authenticated;
alter function public.protect_role() set search_path = public;

-- ---------- after you register on the site, make yourself admin (run with YOUR email): ----------
-- update profiles set role='admin' where id = (select id from auth.users where email = 'you@example.com');
