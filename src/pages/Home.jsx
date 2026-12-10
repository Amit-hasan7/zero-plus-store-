import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useEffect, useState } from 'react'
import { useProducts } from '../lib/useProducts'
import { getBanners } from '../lib/api'

const tiles = [['Men', 'men', '/covers/male.jpg'], ['Women', 'women', '/covers/female.jpg'], ['Kids', 'kids', '/products/kfrock-sage.jpg']]
export default function Home() {
  const { products, error } = useProducts()
  const [banners, setBanners] = useState([])
  useEffect(() => { getBanners().then(setBanners) }, [])
  const fresh = products?.filter((p) => p.is_new).slice(0, 4) || []
  const freshIds = new Set(fresh.map((p) => p.id))
  const best = products?.filter((p) => p.is_best && !freshIds.has(p.id)).slice(0, 4) || []
  return (
    <>
      <section className="bg-ink text-white">
        <div className="wrap grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <h1 className="text-5xl font-bold leading-[1.02] sm:text-7xl">Modern style.<br />Everyone's wardrobe.</h1>
            <p className="mt-5 max-w-md text-white/70">Shirts, kurtis, jackets and kids wear — picked for fit, fabric and everyday life.</p>
            <div className="mt-8 flex gap-3"><Link to="/shop" className="btn-volt">Shop all</Link><Link to="/shop?sort=new" className="btn border border-white/40 bg-transparent hover:bg-white/10">New arrivals</Link></div>
          </div>
          <div className="relative flex items-center justify-center">
            <div aria-hidden="true" className="absolute h-56 w-72 rounded-full bg-volt/20 blur-3xl sm:h-72 sm:w-96" />
            <div className="relative w-full text-center">
              <img src="/banar/zeroplus-logo-transparent-for-dark-bg.png" alt="Zero Plus" className="mx-auto w-full max-w-xl object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,0.45)]" />
              <p className="mt-4 text-[11px] uppercase tracking-[0.35em] text-white/50">Gournadi · Barishal · Bangladesh</p>
            </div>
          </div>
        </div>
      </section>

      {banners.length > 0 && (
        <section className="wrap mt-10 grid gap-4 md:grid-cols-2">
          {banners.map((b) => { const img = <img src={b.image_url} alt={b.title || 'Offer'} className="aspect-[16/7] w-full rounded-lg object-cover" />; return b.link?.startsWith('/') ? <Link key={b.id} to={b.link}>{img}</Link> : <div key={b.id}>{img}</div> })}
        </section>)}

      <section className="wrap mt-10 sm:mt-14">
        <div className="mx-auto grid max-w-6xl grid-cols-3 gap-2 sm:gap-4">
          {tiles.map(([n, c, img]) => (
            <Link key={c} to={`/shop?cat=${c}`} className="group relative aspect-[4/5] overflow-hidden rounded-lg bg-fog">
              <img src={img} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <span className="absolute bottom-2 left-2 rounded bg-paper px-2 py-1 font-display text-sm font-semibold sm:bottom-4 sm:left-4 sm:px-4 sm:py-2 sm:text-lg">{n}</span>
            </Link>
          ))}
        </div>
      </section>

      {error && <p className="wrap mt-10 text-red-600">Could not load products. Check Supabase settings.</p>}
      <Row title="New arrivals" to="/shop?sort=new" list={fresh} />
      <Row title="Best sellers" to="/shop?sort=best" list={best} />

      <section className="wrap mt-20 grid gap-6 border-y border-ink/10 py-10 text-sm sm:grid-cols-3">
        <p><b>Cash on delivery</b><br />Pay when your order arrives.</p>
        <p><b>bKash accepted</b><br />Send money and add your TrxID at checkout.</p>
        <p><b>Easy exchange</b><br />3 days, unworn, with tags.</p>
      </section>
    </>
  )
}
function Row({ title, to, list }) {
  if (!list.length) return null
  return (
    <section className="wrap mt-16">
      <div className="mb-6 flex items-end justify-between"><h2 className="text-3xl font-bold">{title}</h2><Link to={to} className="text-sm underline underline-offset-4">View all</Link></div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </section>
  )
}
