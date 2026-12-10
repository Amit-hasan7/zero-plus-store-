import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, hasSupabase } from '../lib/supabase'
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(hasSupabase)
  useEffect(() => {
    if (!hasSupabase) return
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!user) { setProfile(null); return }
    supabase.from('profiles').select('*').eq('id', user.id).single().then(({ data }) => setProfile(data))
  }, [user])
  const value = {
    user, profile, loading, isAdmin: profile?.role === 'admin',
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password, full_name, phone) => supabase.auth.signUp({ email, password, options: { data: { full_name, phone } } }),
    signOut: () => supabase.auth.signOut(),
    refreshProfile: () => supabase.from('profiles').select('*').eq('id', user.id).single().then(({ data }) => setProfile(data)),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
