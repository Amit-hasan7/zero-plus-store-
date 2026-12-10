import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, hasSupabase } from '../lib/supabase'
import { useAuth } from './Auth'
const Ctx = createContext(null)
export const useWishlist = () => useContext(Ctx)
export function WishlistProvider({ children }) {
  const { user } = useAuth()
  const [ids, setIds] = useState(() => (hasSupabase ? [] : JSON.parse(localStorage.getItem('zp_wish') || '[]')))
  useEffect(() => {
    if (!hasSupabase) return
    if (!user) return setIds([])
    supabase.from('wishlists').select('product_id').then(({ data }) => setIds((data || []).map((r) => r.product_id)))
  }, [user])
  // returns false when the person must log in first
  const toggle = async (id) => {
    const has = ids.includes(id)
    const next = has ? ids.filter((x) => x !== id) : [...ids, id]
    if (!hasSupabase) { localStorage.setItem('zp_wish', JSON.stringify(next)); setIds(next); return true }
    if (!user) return false
    setIds(next)
    if (has) await supabase.from('wishlists').delete().eq('product_id', id).eq('user_id', user.id)
    else await supabase.from('wishlists').insert({ user_id: user.id, product_id: id })
    return true
  }
  return <Ctx.Provider value={{ ids, toggle }}>{children}</Ctx.Provider>
}
