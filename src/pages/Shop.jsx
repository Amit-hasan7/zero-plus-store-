import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useProducts } from '../lib/useProducts'
import { CATEGORIES, discount } from '../lib/api'

export default function Shop() {
  const { products, error } = useProducts()
  const [sp, setSp] = useSearchParams()
  const f = { cat: sp.get('cat') || '', brand: sp.get('brand') || '', sub: sp.get('sub') || '', q: (sp.get('q') || '').toLowerCase(), sale: sp.get('sale') === '1', sort: sp.get('sort') || 'new', max: Number(sp.get('max')) || 0, size: sp.get('size') || '', stock: sp.get('stock') === '1' }
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k === 'cat') n.delete('sub'); setSp(n) }
  const list = useMemo(() => {
    let l = (products || []).filter((p) =>
      (!f.cat || p.category === f.cat) && (!f.brand || p.brand === f.brand) && (!f.sub || p.subcategory === f.sub) &&
      (!f.q || (p.name + p.brand + p.subcategory).toLowerCase().includes(f.q)) &&
      (!f.sale || discount(p) > 0) && (!f.max || p.price <= f.max) &&
      (!f.size || p.variants.some((v) => v.size === f.size && v.stock > 0)) &&
      (!f.stock || p.variants.some((v) => v.stock > 0)))
    const s = { 'price-asc': (a, b) => a.price - b.price, 'price-desc': (a, b) => b.price - a.price, best: (a, b) => Number(!!b.is_best) - Number(!!a.is_best), new: () => 0 }
    return [...l].sort(s[f.sort] || s.new)
  }, [products, sp])
  const subs = CATEGORIES.find((c) => c.slug === f.cat)?.subs || []
  const brandNames = [...new Set((products || []).map((p) => p.brand).filter(Boolean))]
  const sizes = [...new Set((products || []).flatMap((p) => p.variants.map((v) => v.size)))]
  return (
    <div className="wrap py-10">
      <h1 className="text-4xl font-bold">{f.cat ? CATEGORIES.find((c) => c.slug === f.cat)?.name : f.sale ? 'Sale' : 'All products'}</h1>
      <div className="mt-6 grid gap-4 rounded-lg bg-white p-4 text-sm sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        <Sel label="Category" v={f.cat} on={(v) => set('cat', v)} opts={CATEGORIES.map((c) => [c.slug, c.name])} />
        <Sel label="Brand" v={f.brand} on={(v) => set('brand', v)} opts={brandNames.map((b) => [b, b])} />
        <Sel label="Type" v={f.sub} on={(v) => set('sub', v)} opts={subs.map((s) => [s, s])} />
        <Sel label="Size" v={f.size} on={(v) => set('size', v)} opts={sizes.map((s) => [s, s])} />
        <Sel label="Max price" v={String(f.max || '')} on={(v) => set('max', v)} opts={[1000, 1500, 2000, 3000].map((n) => [String(n), `Up to ৳${n}`])} />
        <Sel label="Sort" v={f.sort} on={(v) => set('sort', v)} none="Newest" opts={[['best', 'Best selling'], ['price-asc', 'Price: Low to High'], ['price-desc', 'Price: High to Low']]} />
        <label className="flex items-end gap-2 pb-2"><input type="checkbox" checked={f.stock} onChange={(e) => set('stock', e.target.checked ? '1' : '')} /> In stock only</label>
      </div>
      {error && <p className="mt-6 text-red-600">Could not load products.</p>}
      {!products ? <p className="mt-10">Loading…</p> : list.length === 0 ? <p className="mt-10">No products match.</p> :
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
    </div>
  )
}
function Sel({ label, v, on, opts, none = 'All' }) {
  return <label className="block"><span className="mb-1 block text-xs text-ink/50">{label}</span>
    <select className="input" value={v} onChange={(e) => on(e.target.value)}><option value="">{none}</option>{opts.map(([val, t]) => <option key={val} value={val}>{t}</option>)}</select></label>
}
