import { Link, useNavigate } from 'react-router-dom'
import { taka, discount } from '../lib/api'
import { useWishlist } from '../context/Wishlist'
export default function ProductCard({ p }) {
  const d = discount(p)
  const { ids, toggle } = useWishlist()
  const nav = useNavigate()
  const liked = ids.includes(p.id)
  const colors = [...new Map(p.variants.map((v) => [v.color, v.color_hex])).entries()]
  const soldOut = p.variants.every((v) => v.stock <= 0)
  const heart = async (e) => { e.preventDefault(); e.stopPropagation(); if (!(await toggle(p.id))) nav('/login?next=/wishlist') }
  return (
    <Link to={`/product/${p.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-fog">
        <img src={p.images[0]?.url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {d > 0 && <span className="absolute left-2 top-2 rounded bg-volt px-2 py-0.5 text-xs font-bold">-{d}%</span>}
        <button onClick={heart} aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-paper/90 text-base">{liked ? '♥' : '♡'}</button>
        {soldOut && <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-1 text-center text-xs text-white">Sold out</span>}
      </div>
      <div className="mt-3 space-y-1">
        <p className="text-xs text-ink/50">{p.brand}</p>
        <p className="font-medium leading-snug">{p.name}</p>
        <p className="text-sm"><b>{taka(p.price)}</b> {d > 0 && <s className="ml-1 text-ink/40">{taka(p.original_price)}</s>}</p>
        <div className="flex gap-1">{colors.map(([c, h]) => <span key={c} title={c} className="h-3.5 w-3.5 rounded-full border border-ink/20" style={{ background: h }} />)}</div>
      </div>
    </Link>
  )
}
