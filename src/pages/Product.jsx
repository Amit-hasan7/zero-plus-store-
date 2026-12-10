import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useProducts } from '../lib/useProducts'
import { useCart } from '../context/Cart'
import { useWishlist } from '../context/Wishlist'
import { useAuth } from '../context/Auth'
import { supabase, hasSupabase } from '../lib/supabase'
import { taka, discount } from '../lib/api'

const KIDS_GUIDE = [['2-3Y', '92–98 cm'], ['4-5Y', '104–110 cm'], ['6-7Y', '116–122 cm'], ['8-9Y', '128–134 cm']]
export default function Product() {
  const { slug } = useParams()
  const { products } = useProducts()
  const { add } = useCart()
  const { ids, toggle } = useWishlist()
  const nav = useNavigate()
  const p = products?.find((x) => x.slug === slug)
  const colors = useMemo(() => (p ? [...new Map(p.variants.map((v) => [v.color, v.color_hex])).entries()] : []), [p])
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [guide, setGuide] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { if (p) { setColor(colors[0][0]); setSize('') ; setQty(1); window.scrollTo(0, 0) } }, [p?.id])
  if (!products) return <p className="wrap py-20">Loading…</p>
  if (!p) return <p className="wrap py-20">Product not found. <Link className="underline" to="/shop">Back to shop</Link></p>
  const vs = p.variants.filter((v) => v.color === color)
  const variant = vs.find((v) => v.size === size)
  const imgs = p.images.filter((i) => i.color === color)
  const gallery = imgs.length ? imgs : p.images
  const d = discount(p)
  const go = (buy) => {
    if (!variant) return setMsg('Please select a size.')
    if (variant.stock <= 0) return setMsg('This size is sold out.')
    add({ variantId: variant.id, productId: p.id, slug: p.slug, name: p.name, brand: p.brand, image: gallery[0]?.url, size, color, price: p.price, qty, stock: variant.stock })
    setMsg('')
    if (buy) nav('/checkout')
  }
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4)
  return (
    <div className="wrap py-10">
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <img src={gallery[0]?.url} alt={`${p.name} ${color}`} className="aspect-[3/4] w-full rounded-lg bg-fog object-cover" />
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {p.images.map((i) => (
                <button key={i.url} type="button" title={i.color} aria-label={`Colour ${i.color}`} aria-pressed={i.color === color}
                  onClick={() => { setColor(i.color); setSize(''); setMsg('') }}
                  className={`shrink-0 overflow-hidden rounded-md border-2 transition ${i.color === color ? 'border-ink' : 'border-transparent ring-1 ring-ink/15 hover:ring-ink/40'}`}>
                  <img src={i.url} alt={i.color} className="h-20 w-16 object-cover sm:h-24 sm:w-20" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="md:sticky md:top-24 md:self-start">
          <p className="text-sm text-ink/50">{p.brand}</p>
          <div className="mt-1 flex items-start justify-between gap-3"><h1 className="text-4xl font-bold">{p.name}</h1>
            <button aria-label="Wishlist" className="mt-1 rounded-full border border-ink/20 px-3 py-1.5 text-lg" onClick={async () => { if (!(await toggle(p.id))) nav('/login?next=/product/' + p.slug) }}>{ids.includes(p.id) ? '♥' : '♡'}</button></div>
          <p className="mt-3 text-2xl"><b>{taka(p.price)}</b> {d > 0 && <><s className="ml-2 text-lg text-ink/40">{taka(p.original_price)}</s><span className="ml-2 rounded bg-volt px-2 py-0.5 text-sm font-bold">-{d}%</span></>}</p>
          <p className="mt-5 text-sm font-medium">Colour: {color}</p>
          <div className="mt-6 flex items-center justify-between text-sm font-medium"><span>Size</span><button className="underline" onClick={() => setGuide(!guide)}>Size guide</button></div>
          <div className="mt-2 flex flex-wrap gap-2">{vs.map((v) => <button key={v.id} disabled={v.stock <= 0} onClick={() => setSize(v.size)} className={`min-w-14 rounded-md border px-3 py-2 text-sm disabled:text-ink/30 disabled:line-through ${v.size === size ? 'border-ink bg-ink text-white' : 'border-ink/20'}`}>{v.size}</button>)}</div>
          {guide && <div className="mt-3 rounded-lg bg-white p-4 text-sm">{p.category === 'kids'
            ? <table className="w-full"><tbody>{KIDS_GUIDE.map(([a, b]) => <tr key={a}><td className="py-1 font-medium">{a}</td><td>Height {b}</td></tr>)}</tbody></table>
            : <p>Add this product's real size chart (chest / length in inches) in the description or an image. Sizes vary by product.</p>}</div>}
          {variant && <p className={`mt-3 text-sm ${variant.stock <= 3 ? 'text-red-600' : 'text-ink/60'}`}>{variant.stock <= 0 ? 'Sold out' : variant.stock <= 3 ? `Only ${variant.stock} left` : 'In stock'}</p>}
          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-md border border-ink/20"><button className="px-3 py-2" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span className="w-8 text-center text-sm">{qty}</span><button className="px-3 py-2" onClick={() => setQty(Math.min(variant?.stock || 10, qty + 1))}>+</button></div>
            <button className="btn-line flex-1" onClick={() => go(false)}>Add to cart</button>
            <button className="btn flex-1" onClick={() => go(true)}>Buy now</button>
          </div>
          {msg && <p className="mt-3 text-sm text-red-600">{msg}</p>}
          <p className="mt-8 text-sm leading-relaxed text-ink/80">{p.description}</p>
          <ul className="mt-6 space-y-1 border-t border-ink/10 pt-4 text-sm text-ink/70"><li>Delivery inside Dhaka ৳70, outside ৳120 (free over ৳3,000)</li><li>Cash on delivery or bKash</li><li>Exchange within 3 days, unworn with tags</li></ul>
        </div>
      </div>
      <Reviews productId={p.id} />
      {related.length > 0 && <section className="mt-20"><h2 className="mb-6 text-2xl font-bold">You may also like</h2><div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>}
    </div>
  )
}

function Reviews({ productId }) {
  const { user, profile } = useAuth()
  const [rows, setRows] = useState([])
  const [rating, setRating] = useState(5)
  const [body, setBody] = useState('')
  const [msg, setMsg] = useState('')
  const load = () => supabase.from('reviews').select('*').eq('product_id', productId).order('created_at', { ascending: false }).then(({ data }) => setRows(data || []))
  useEffect(() => { if (hasSupabase && typeof productId === 'string') load() }, [productId, user])
  if (!hasSupabase) return null
  const shown = rows.filter((r) => r.approved || r.user_id === user?.id)
  const approved = rows.filter((r) => r.approved)
  const avg = approved.length ? (approved.reduce((s, r) => s + r.rating, 0) / approved.length).toFixed(1) : null
  const mine = rows.some((r) => r.user_id === user?.id)
  const submit = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('reviews').insert({ product_id: productId, user_id: user.id, rating, body: body.trim().slice(0, 1000), reviewer_name: profile?.full_name || 'Customer' })
    if (error) return setMsg(error.message)
    setMsg('Thanks! Your review will show after approval.'); setBody(''); load()
  }
  return (
    <section className="mt-16 max-w-2xl">
      <h2 className="text-2xl font-bold">Reviews {avg && <span className="ml-2 text-base font-normal">★ {avg} ({approved.length})</span>}</h2>
      {shown.length === 0 && <p className="mt-3 text-sm text-ink/60">No reviews yet.</p>}
      {shown.map((r) => <div key={r.id} className="mt-4 border-b border-ink/10 pb-4 text-sm"><p><b>{'★'.repeat(r.rating)}</b><span className="text-ink/30">{'★'.repeat(5 - r.rating)}</span> · {r.reviewer_name || 'Customer'}{!r.approved && <i className="ml-2 text-ink/50">(awaiting approval)</i>}</p>{r.body && <p className="mt-1 text-ink/80">{r.body}</p>}</div>)}
      {user ? !mine && (
        <form onSubmit={submit} className="mt-6 space-y-2 text-sm">
          <select className="input !w-auto" value={rating} onChange={(e) => setRating(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select>
          <textarea className="input" rows={3} maxLength={1000} placeholder="Write your review" value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="btn">Submit review</button>{msg && <p>{msg}</p>}
        </form>
      ) : <p className="mt-4 text-sm"><Link className="underline" to="/login">Log in</Link> to write a review.</p>}
    </section>
  )
}
