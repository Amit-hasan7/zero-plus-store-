import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useCart } from '../context/Cart'
import { useAuth } from '../context/Auth'
import { taka } from '../lib/api'

const env = import.meta.env
export default function Layout() {
  const { count } = useCart()
  const { user } = useAuth()
  const nav = useNavigate()
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')
  const links = [['Men', '/shop?cat=men'], ['Women', '/shop?cat=women'], ['Kids', '/shop?cat=kids'], ['Brands', '/brands'], ['Sale', '/shop?sale=1']]
  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-ink py-2 text-center text-xs text-white">Free delivery over {taka(3000)} · Cash on delivery all over Bangladesh</div>
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/95 backdrop-blur">
        <div className="wrap flex h-16 items-center gap-6">
          <button className="md:hidden" aria-label="Menu" onClick={() => setMenu(!menu)}>☰</button>
          <Link to="/" className="flex items-center gap-2"><img src="/logo.jpg" alt="Zero Plus" className="h-9 w-9 rounded" /><span className="font-display text-lg font-bold">Zero Plus</span></Link>
          <nav className="hidden gap-6 text-sm font-medium md:flex">
            {links.map(([n, to]) => <NavLink key={n} to={to} className="hover:underline underline-offset-4">{n}</NavLink>)}
          </nav>
          <form className="ml-auto hidden max-w-xs flex-1 sm:block" onSubmit={(e) => { e.preventDefault(); nav(`/shop?q=${encodeURIComponent(q)}`) }}>
            <input className="input" placeholder="Search products" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} />
          </form>
          <div className="ml-auto flex items-center gap-4 text-sm font-medium sm:ml-0">
            <Link to="/wishlist" aria-label="Wishlist">♡</Link>
            <Link to={user ? '/account' : '/login'}>{user ? 'Account' : 'Login'}</Link>
            <Link to="/cart" className="relative">Cart<span className="ml-1 rounded-full bg-volt px-1.5 text-xs font-bold">{count}</span></Link>
          </div>
        </div>
        {menu && <div className="border-t border-ink/10 p-4 md:hidden">{links.map(([n, to]) => <Link key={n} to={to} onClick={() => setMenu(false)} className="block py-2 font-medium">{n}</Link>)}</div>}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="mt-20 bg-ink text-white">
        <div className="wrap grid gap-8 py-12 text-sm sm:grid-cols-3">
          <div><img src="/logo.jpg" alt="" className="mb-3 h-12 w-12 rounded" /><p className="max-w-xs text-white/70">Modern style for men, women and kids. Quality you can feel, prices that make sense.</p></div>
          <div className="space-y-2"><p className="font-semibold">Shop</p>{links.map(([n, to]) => <Link key={n} className="block text-white/70 hover:text-white" to={to}>{n}</Link>)}</div>
          <div className="space-y-2"><p className="font-semibold">Help</p>
            <Link to="/about" className="block text-white/70 hover:text-white">About us</Link>
            <Link to="/policies" className="block text-white/70 hover:text-white">Delivery, exchange &amp; privacy</Link>
            {env.VITE_SHOP_PHONE && <p className="text-white/70">Call / WhatsApp: {env.VITE_SHOP_PHONE}</p>}
            {env.VITE_SHOP_FACEBOOK && <a className="block text-white/70 hover:text-white" href={env.VITE_SHOP_FACEBOOK} target="_blank" rel="noopener noreferrer">Facebook</a>}
            {env.VITE_SHOP_ADDRESS && <p className="text-white/70">{env.VITE_SHOP_ADDRESS}</p>}
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">© {new Date().getFullYear()} Zero Plus</div>
      </footer>
    </div>
  )
}
