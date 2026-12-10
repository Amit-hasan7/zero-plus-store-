import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useProducts } from '../lib/useProducts'
import { useWishlist } from '../context/Wishlist'
import { getBrands } from '../lib/api'
import { useEffect } from 'react'

export function Brands() {
  const { products } = useProducts()
  const [brands, setBrands] = useState([])
  const [q, setQ] = useState('')
  useEffect(() => { getBrands().then(setBrands) }, [])
  const list = brands.filter((b) => b.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="wrap py-10">
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="text-4xl font-bold">Brands</h1><input className="input max-w-xs" placeholder="Search brands" value={q} onChange={(e) => setQ(e.target.value)} maxLength={40} /></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((b) => {
          const n = products?.filter((p) => p.brand === b.name).length ?? 0
          return (
            <Link key={b.name} to={`/shop?brand=${encodeURIComponent(b.name)}`} className="rounded-lg bg-white p-6 transition hover:shadow-md">
              {b.logo_url ? <img src={b.logo_url} alt="" className="mb-3 h-14 w-14 rounded object-cover" /> : <img src="/logo.jpg" alt="" className="mb-3 h-14 w-14 rounded" />}
              <h2 className="font-display text-xl font-semibold">{b.name}</h2>
              <p className="mt-1 text-sm text-ink/60">{b.description}</p>
              <p className="mt-3 text-sm font-medium">{n} product{n === 1 ? '' : 's'} →</p>
            </Link>)
        })}
        {!list.length && <p>No brands found.</p>}
      </div>
    </div>
  )
}
export function Wishlist() {
  const { products } = useProducts()
  const { ids } = useWishlist()
  const list = useMemo(() => (products || []).filter((p) => ids.includes(p.id)), [products, ids])
  return (
    <div className="wrap py-10">
      <h1 className="text-4xl font-bold">Wishlist</h1>
      {!products ? <p className="mt-8">Loading…</p> : !list.length ? <p className="mt-8">Nothing saved yet. Tap ♡ on any product. <Link to="/shop" className="underline">Browse</Link></p> :
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
    </div>
  )
}
const Page = ({ title, children }) => <div className="wrap max-w-3xl py-12"><h1 className="mb-6 text-4xl font-bold">{title}</h1><div className="space-y-4 leading-relaxed text-ink/80">{children}</div></div>
export const About = () => (
  <Page title="About Zero Plus">
    <p>Zero Plus is a Bangladeshi fashion store for men, women and kids. We pick fabrics and fits that work every day, and sell them at fair prices.</p>
    <p>Every order is checked and confirmed by phone before it ships.</p>
  </Page>)
export const Policies = () => (
  <Page title="Policies">
    <h2 className="font-display text-xl font-semibold text-ink">Delivery</h2>
    <p>Inside Dhaka ৳70, outside Dhaka ৳120. Free delivery on orders of ৳3,000 or more. Usually 2–4 working days.</p>
    <h2 className="font-display text-xl font-semibold text-ink">Exchange</h2>
    <p>Exchange within 3 days of delivery if the item is unworn, unwashed and has its tags. Wrong or damaged items are replaced free of charge.</p>
    <h2 className="font-display text-xl font-semibold text-ink">Payment</h2>
    <p>Cash on delivery, or bKash Send Money with your TrxID. bKash orders are confirmed after we verify the payment.</p>
    <h2 className="font-display text-xl font-semibold text-ink">Privacy</h2>
    <p>We only use your name, phone and address to deliver your order. We never sell your data and never store card details.</p>
  </Page>)
