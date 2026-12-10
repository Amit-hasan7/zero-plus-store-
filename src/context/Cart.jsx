import { createContext, useContext, useEffect, useMemo, useState } from 'react'
const Ctx = createContext(null)
export const useCart = () => useContext(Ctx)
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem('zp_cart')) || [] } catch { return [] } })
  const [open, setOpen] = useState(false)
  const [coupon, setCoupon] = useState(null) // { code, percent }
  useEffect(() => localStorage.setItem('zp_cart', JSON.stringify(items)), [items])
  const add = (it) => {
    setItems((cur) => {
      const f = cur.find((c) => c.variantId === it.variantId)
      const qty = Math.min((f?.qty || 0) + it.qty, it.stock || 10)
      return f ? cur.map((c) => (c.variantId === it.variantId ? { ...c, qty } : c)) : [...cur, { ...it, qty }]
    })
    setOpen(true)
  }
  const setQty = (id, qty) => setItems((c) => c.map((i) => (i.variantId === id ? { ...i, qty: Math.max(1, Math.min(qty, i.stock || 10)) } : i)))
  const remove = (id) => setItems((c) => c.filter((i) => i.variantId !== id))
  const clear = () => { setItems([]); setCoupon(null) }
  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.qty, 0), [items])
  const off = coupon ? Math.floor((subtotal * coupon.percent) / 100) : 0
  const count = items.reduce((s, i) => s + i.qty, 0)
  return <Ctx.Provider value={{ items, add, setQty, remove, clear, subtotal, count, open, setOpen, coupon, setCoupon, off }}>{children}</Ctx.Provider>
}
