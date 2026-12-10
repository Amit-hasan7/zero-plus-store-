import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/Auth'
import { hasSupabase, supabase } from '../lib/supabase'
import { myOrders, taka } from '../lib/api'

export function Login() {
  const { signIn, signUp, user } = useAuth()
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const [mode, setMode] = useState('in')
  const [f, setF] = useState({ email: '', password: '', name: '', phone: '' })
  const [msg, setMsg] = useState('')
  const next = sp.get('next')?.startsWith('/') ? sp.get('next') : '/account'
  useEffect(() => { if (user) nav(next) }, [user])
  if (!hasSupabase) return <div className="wrap py-24 text-center">Login needs Supabase. Add your keys in <code>.env</code> (see README).</div>
  const submit = async (e) => {
    e.preventDefault(); setMsg('')
    if (f.password.length < 8) return setMsg('Password must be at least 8 characters.')
    const r = mode === 'in' ? await signIn(f.email, f.password) : await signUp(f.email, f.password, f.name, f.phone)
    if (r.error) setMsg(r.error.message)
    else if (mode === 'up' && !r.data.session) setMsg('Check your email to confirm your account, then log in.')
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-sm space-y-3 px-4 py-16">
      <h1 className="text-3xl font-bold">{mode === 'in' ? 'Login' : 'Create account'}</h1>
      {mode === 'up' && <><input className="input" placeholder="Full name" value={f.name} onChange={set('name')} required maxLength={80} /><input className="input" placeholder="Phone" value={f.phone} onChange={set('phone')} maxLength={11} /></>}
      <input className="input" type="email" placeholder="Email" value={f.email} onChange={set('email')} required autoComplete="email" />
      <input className="input" type="password" placeholder="Password (8+ characters)" value={f.password} onChange={set('password')} required autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
      {msg && <p className="text-sm text-red-600">{msg}</p>}
      <button className="btn w-full">{mode === 'in' ? 'Login' : 'Register'}</button>
      <button type="button" className="text-sm underline" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'New here? Create an account' : 'Have an account? Login'}</button>
    </form>
  )
}

const STEPS = ['pending', 'confirmed', 'shipped', 'delivered']
const LABEL = { pending: 'Order placed', confirmed: 'Confirmed', shipped: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled' }
export function Account() {
  const { user, profile, isAdmin, signOut, refreshProfile } = useAuth()
  const [orders, setOrders] = useState(null)
  const [p, setP] = useState({ full_name: '', phone: '' })
  const [saved, setSaved] = useState('')
  useEffect(() => { myOrders(user?.id).then(setOrders).catch(() => setOrders([])) }, [user])
  useEffect(() => { if (profile) setP({ full_name: profile.full_name || '', phone: profile.phone || '' }) }, [profile])
  const save = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update({ full_name: p.full_name.trim(), phone: p.phone.trim() }).eq('id', user.id)
    setSaved(error ? error.message : 'Saved'); refreshProfile()
  }
  return (
    <div className="wrap grid gap-10 py-10 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <h1 className="mb-6 text-3xl font-bold">My orders</h1>
        {!orders ? <p>Loading…</p> : orders.length === 0 ? <p>No orders yet. <Link className="underline" to="/shop">Start shopping</Link></p> :
          orders.map((o) => (
            <div key={o.id || o.order_no} className="mb-4 rounded-lg bg-white p-4 text-sm">
              <div className="flex justify-between"><b>{o.order_no}</b><span>{o.total != null ? taka(o.total) : ''}</span></div>
              <p className="text-ink/60">{new Date(o.created_at).toLocaleDateString()} · {o.payment_method || o.payment}</p>
              {o.status === 'cancelled' ? <p className="mt-3 font-medium text-red-600">Cancelled</p> : <>
                <div className="mt-3 flex gap-1">{STEPS.map((st, i) => <div key={st} className={`h-1.5 flex-1 rounded ${i <= STEPS.indexOf(o.status) ? 'bg-ink' : 'bg-fog'}`} />)}</div>
                <div className="mt-1 flex justify-between text-xs text-ink/50">{STEPS.map((st) => <span key={st} className={st === o.status ? 'font-semibold text-ink' : ''}>{LABEL[st]}</span>)}</div></>}
              <ul className="mt-3 text-ink/70">{(o.order_items || o.items || []).map((i, n) => <li key={n}>{i.quantity || i.qty}× {i.product_name || i.name} — {i.color}, {i.size}</li>)}</ul>
            </div>))}
      </div>
      <aside className="space-y-4">
        {hasSupabase && <>
          <form onSubmit={save} className="space-y-3 rounded-lg bg-white p-5"><h2 className="font-display text-lg font-semibold">Profile</h2>
            <input className="input" placeholder="Full name" value={p.full_name} onChange={(e) => setP({ ...p, full_name: e.target.value })} maxLength={80} />
            <input className="input" placeholder="Phone" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} maxLength={11} />
            <button className="btn w-full">Save</button>{saved && <p className="text-xs">{saved}</p>}</form>
          <Addresses user={user} />
          <Password />
        </>}
        {isAdmin && <Link to="/admin" className="btn-volt w-full">Admin dashboard</Link>}
        <Link to="/wishlist" className="btn-line w-full">My wishlist</Link>
        <button className="btn-line w-full" onClick={signOut}>Logout</button>
      </aside>
    </div>
  )
}
function Addresses({ user }) {
  const [rows, setRows] = useState([])
  const [f, setF] = useState({ label: '', address: '', district: 'Dhaka' })
  const [msg, setMsg] = useState('')
  const load = () => supabase.from('addresses').select('*').then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])
  const add = async (e) => {
    e.preventDefault()
    if (f.address.trim().length < 8) return setMsg('Enter the full address.')
    const { error } = await supabase.from('addresses').insert({ user_id: user.id, label: f.label.trim().slice(0, 30), address: f.address.trim().slice(0, 300), district: f.district.trim() || 'Dhaka' })
    setMsg(error ? error.message : ''); if (!error) { setF({ label: '', address: '', district: f.district }); load() }
  }
  return (
    <div className="space-y-3 rounded-lg bg-white p-5 text-sm"><h2 className="font-display text-lg font-semibold">Saved addresses</h2>
      {rows.map((a) => <div key={a.id} className="flex justify-between gap-2 border-b border-ink/10 pb-2"><span><b>{a.label || 'Address'}</b><br />{a.address}, {a.district}</span><button className="underline" onClick={() => supabase.from('addresses').delete().eq('id', a.id).then(load)}>Delete</button></div>)}
      <form onSubmit={add} className="space-y-2"><input className="input" placeholder="Label (Home, Office)" maxLength={30} value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
        <textarea className="input" rows={2} placeholder="Full address" maxLength={300} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        <input className="input" placeholder="District" maxLength={40} value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} />
        <button className="btn-line w-full">Add address</button>{msg && <p className="text-xs text-red-600">{msg}</p>}</form></div>
  )
}
function Password() {
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const change = async (e) => {
    e.preventDefault()
    if (pw.length < 8) return setMsg('Use at least 8 characters.')
    const { error } = await supabase.auth.updateUser({ password: pw })
    setMsg(error ? error.message : 'Password changed.'); if (!error) setPw('')
  }
  return <form onSubmit={change} className="space-y-2 rounded-lg bg-white p-5 text-sm"><h2 className="font-display text-lg font-semibold">Change password</h2>
    <input className="input" type="password" autoComplete="new-password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} />
    <button className="btn-line w-full">Update</button>{msg && <p className="text-xs">{msg}</p>}</form>
}
