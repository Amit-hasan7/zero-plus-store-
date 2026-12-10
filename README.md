# Zero Plus Store

React + Vite + Tailwind + Supabase. Demo mode চলে Supabase ছাড়াই (products/cart/checkout), real mode-এ login, orders, admin।

## 1. Local-এ চালাও (demo mode)
```
npm install
npm run dev
```
Browser-এ http://localhost:5173 — `.env` না থাকলে demo catalogue দেখাবে (orders শুধু তোমার browser-এ save হবে)।

## 2. Supabase connect (real store)
1. supabase.com → New project (region: Singapore)।
2. SQL Editor-এ ক্রমে তিনটা file আলাদা query tab-এ paste করে Run: `supabase/schema.sql` → `supabase/update-1.sql` → `supabase/seed.sql`। ("Run and enable RLS" দাও।)
3. Project Settings → API থেকে **URL** আর **anon public key** নিয়ে `.env` বানাও (`.env.example` copy করে):
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   VITE_BKASH_NUMBER=01XXXXXXXXX
   ```
   `service_role` key কখনো frontend/GitHub-এ দেবে না।
4. Authentication → Providers → Email: "Confirm email" ON রাখো। Auth → Rate limits ডিফল্ট রাখো।
5. সাইটে Register করো, তারপর SQL Editor-এ নিজের email দিয়ে admin বানাও:
   `update profiles set role='admin' where id=(select id from auth.users where email='you@example.com');`
6. Seed image গুলো `public/products/` থেকে আসে। নতুন product Admin → Products থেকে add করলে image Supabase Storage-এ যায়।

## 3. Deploy (GitHub + Vercel)
GitHub-এ push (`.env` যাবে না — `.gitignore`-এ আছে) → vercel.com → Import → Environment Variables-এ ওই ৩টা বসাও → Deploy। `vercel.json`-এ security headers (CSP, HSTS, no-framing) আগে থেকেই আছে। Domain: Vercel → Settings → Domains।

## Security — যা করা আছে
- সব table-এ Row Level Security; customer শুধু নিজের order/profile দেখে।
- Order শুধু `place_order()` function দিয়ে হয়: price, stock, delivery, coupon server-এ হিসাব হয় — browser-এ price বদলালেও লাভ নেই।
- কেউ নিজেকে admin বানাতে পারে না (trigger)। Admin page UI-তে guard আছে, আসল আটকানো database policy দিয়ে।
- Image upload: শুধু admin, শুধু jpg/png/webp, max 3 MB। bKash TrxID duplicate হয় না।
- CSP/HSTS/X-Frame-Options headers, input validation, per-user order rate limit (ঘণ্টায় ৫টা)।
- React text escape করে (XSS কম); কোথাও `dangerouslySetInnerHTML` নেই।

## যা যা আছে
Home (banners), Men/Women/Kids, Brands (search সহ), Shop filters/sort, Product (colour photo, size guide, reviews, wishlist), Cart + coupon, Checkout (COD, bKash manual, saved address), Account (orders tracking, addresses, password, wishlist), About/Policies, robots.txt।
Admin: Overview (sales, low stock), Orders (filter/search, status, bKash Mark paid), Products (add/edit/hide/delete, add colour, stock), Customers, Coupons, Reviews approve, Banners।

## এখনো বাকি
- bKash PGW (auto payment): merchant account + Supabase Edge Function লাগবে (key/secret frontend-এ নয়)। এখন manual Send Money + TrxID।
- Nagad/Card, order cancel করলে stock auto-ফেরত, email/SMS notification।
- Prices/names সব **placeholder** — Admin থেকে বদলাও।
- Footer contact: `.env`-এ VITE_SHOP_PHONE / VITE_SHOP_FACEBOOK / VITE_SHOP_ADDRESS দাও।

## Resources
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Auth: https://supabase.com/docs/guides/auth
- Storage policies: https://supabase.com/docs/guides/storage/security/access-control
- Vercel env vars: https://vercel.com/docs/projects/environment-variables
- bKash Tokenized Checkout: https://developer.bka.sh
- Tailwind: https://tailwindcss.com/docs
