import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import { Cart, Checkout } from './pages/CartCheckout'
import { Login, Account } from './pages/Account'
import { Brands, Wishlist, About, Policies } from './pages/Extras'
import { useAuth } from './context/Auth'
const Admin = lazy(() => import('./pages/Admin'))

function Guard({ admin, children }) {
  const { user, profile, loading } = useAuth()
  if (loading) return <p className="wrap py-20">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  if (admin) { if (!profile) return <p className="wrap py-20">Loading…</p>; if (profile.role !== 'admin') return <Navigate to="/" replace /> }
  return children
}
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:slug" element={<Product />} />
        <Route path="brands" element={<Brands />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="about" element={<About />} />
        <Route path="policies" element={<Policies />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="login" element={<Login />} />
        <Route path="account" element={<Guard><Account /></Guard>} />
        <Route path="admin" element={<Guard admin><Suspense fallback={<p className="wrap py-20">Loading…</p>}><Admin /></Suspense></Guard>} />
        <Route path="*" element={<p className="wrap py-20">Page not found.</p>} />
      </Route>
    </Routes>
  )
}
