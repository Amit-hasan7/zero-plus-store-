import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/Cart'
import { useAuth } from '../context/Auth'
import { hasSupabase } from '../lib/supabase'
import { supabase } from '../lib/supabase'
import { placeOrder, checkCoupon, taka, deliveryFee, DELIVERY } from '../lib/api'

export function Cart() {
  const { items, setQty, remove, subtotal } = useCart()
  if (!items.length) return <div className="wrap py-24 text-center"><h1 className="text-3xl font-bold">Your cart is empty</h1><Link to="/shop" className="btn mt-6">Continue shopping</Link></div>
  return (
    <div className="wrap grid gap-10 py-10 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <h1 className="mb-6 text-3xl font-bold">Cart</h1>
        {items.map((i) => (
          <div key={i.variantId} className="flex gap-4 border-b border-ink/10 py-4">
            <img src={i.image} alt="" className="h-28 w-24 rounded object-cover" />
            <div className="flex-1 text-sm">
              <Link to={`/product/${i.slug}`} className="font-medium">{i.name}</Link>
              <p className="text-ink/60">{i.color} · {i.size}</p>
              <p className="mt-1">{taka(i.price)}</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex items-center rounded border border-ink/20"><button className="px-2.5 py-1" onClick={() => setQty(i.variantId, i.qty - 1)}>−</button><span className="w-7 text-center">{i.qty}</span><button className="px-2.5 py-1" onClick={() => setQty(i.variantId, i.qty + 1)}>+</button></div>
                <button className="text-xs underline" onClick={() => remove(i.variantId)}>Remove</button>
              </div>
            </div>
            <b className="text-sm">{taka(i.price * i.qty)}</b>
          </div>
        ))}
      </div>
      <Summary />
      <div className="lg:col-start-3"><Link to="/checkout" className="btn w-full">Checkout</Link></div>
    </div>
  )
}
function Summary({ district }) {
  const { subtotal, coupon, setCoupon, off } = useCart()
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const fee = deliveryFee(subtotal, district || 'Dhaka')
  const apply = async () => {
    setMsg('')
    try {
      const pct = await checkCoupon(code, subtotal)
      if (!pct) return setMsg('Invalid or expired coupon.')
      setCoupon({ code: code.trim().toUpperCase(), percent: pct }); setCode('')
    } catch (ex) { setMsg(ex.message) }
  }
  return (
    <aside className="h-fit rounded-lg bg-white p-5 text-sm lg:col-start-3 lg:row-start-1">
      <h2 className="mb-3 font-display text-lg font-semibold">Order summary</h2>
      <Row a="Subtotal" b={taka(subtotal)} />
      {coupon && <Row a={<>Coupon {coupon.code} (-{coupon.percent}%) <button type="button" className="ml-1 underline" onClick={() => setCoupon(null)}>remove</button></>} b={'-' + taka(off)} />}
      <Row a={district ? 'Delivery' : 'Delivery (from)'} b={fee ? taka(fee) : 'Free'} />
      <div className="mt-3 border-t border-ink/10 pt-3"><Row a={<b>Total</b>} b={<b>{taka(subtotal + fee - off)}</b>} /></div>
      {!coupon && <div className="mt-4 flex gap-2"><input className="input" placeholder="Coupon code" maxLength={30} value={code} onChange={(e) => setCode(e.target.value)} /><button type="button" className="btn-line !px-4" onClick={apply}>Apply</button></div>}
      {msg && <p className="mt-2 text-xs text-red-600">{msg}</p>}
      <p className="mt-3 text-xs text-ink/50">Free delivery over {taka(DELIVERY.freeOver)}. The final amount is confirmed by the server when you place the order.</p>
    </aside>
  )
}
const Row = ({ a, b }) => <div className="flex justify-between py-1"><span>{a}</span><span>{b}</span></div>

const DISTRICTS = 'Dhaka,Gazipur,Narayanganj,Narsingdi,Manikganj,Munshiganj,Tangail,Kishoreganj,Faridpur,Gopalganj,Madaripur,Rajbari,Shariatpur,Chattogram,Cox\'s Bazar,Cumilla,Feni,Noakhali,Lakshmipur,Chandpur,Brahmanbaria,Khagrachhari,Rangamati,Bandarban,Sylhet,Moulvibazar,Habiganj,Sunamganj,Rajshahi,Bogura,Pabna,Sirajganj,Natore,Naogaon,Joypurhat,Chapainawabganj,Khulna,Jashore,Satkhira,Bagerhat,Kushtia,Magura,Narail,Meherpur,Chuadanga,Jhenaidah,Barishal,Bhola,Patuakhali,Pirojpur,Jhalokati,Barguna,Rangpur,Dinajpur,Thakurgaon,Panchagarh,Nilphamari,Lalmonirhat,Kurigram,Gaibandha,Mymensingh,Jamalpur,Netrokona,Sherpur'.split(',')

export function Checkout() {
  const { items, subtotal, clear, coupon, off } = useCart()
  const [saved, setSaved] = useState([])
  const { user, profile } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({ name: profile?.full_name || '', phone: profile?.phone || '', address: '', district: 'Dhaka', payment: 'cod', trx: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  useEffect(() => { if (hasSupabase && user) supabase.from('addresses').select('*').then(({ data }) => setSaved(data || [])) }, [user])
  useEffect(() => { if (profile) setF((x) => ({ ...x, name: x.name || profile.full_name || '', phone: x.phone || profile.phone || '' })) }, [profile])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  if (done) return <div className="wrap py-24 text-center"><h1 className="text-4xl font-bold">Thank you!</h1><p className="mt-3">Your order <b>{done}</b> has been placed. We'll call you to confirm.</p><Link to="/shop" className="btn mt-6">Keep shopping</Link></div>
  if (!items.length) return <div className="wrap py-24 text-center"><p>Your cart is empty.</p><Link to="/shop" className="btn mt-4">Shop</Link></div>
  if (hasSupabase && !user) return <div className="wrap py-24 text-center"><p className="mb-4">Please log in to place your order.</p><Link to="/login?next=/checkout" className="btn">Login / Register</Link></div>
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (f.name.trim().length < 2) return setErr('Enter your full name.')
    if (!/^01[3-9]\d{8}$/.test(f.phone.trim())) return setErr('Enter a valid Bangladeshi mobile number (01XXXXXXXXX).')
    if (f.address.trim().length < 8) return setErr('Enter your full delivery address.')
    if (f.payment === 'bkash' && !/^[A-Za-z0-9]{8,12}$/.test(f.trx.trim())) return setErr('Enter your bKash TrxID (8–12 letters/numbers).')
    setBusy(true)
    try {
      const r = await placeOrder({ items, ...f, name: f.name.trim(), phone: f.phone.trim(), address: f.address.trim(), trx: f.trx.trim(), coupon: coupon?.code })
      clear(); setDone(r.order_no)
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="wrap grid gap-10 py-10 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <h1 className="text-3xl font-bold">Checkout</h1>
        {saved.length > 0 && <select className="input" defaultValue="" onChange={(e) => { const a = saved.find((x) => x.id === e.target.value); if (a) setF({ ...f, address: a.address, district: a.district }) }}><option value="">Use a saved address…</option>{saved.map((a) => <option key={a.id} value={a.id}>{a.label || a.address.slice(0, 40)}</option>)}</select>}
        <input className="input" placeholder="Full name" maxLength={80} value={f.name} onChange={set('name')} autoComplete="name" />
        <input className="input" placeholder="Phone (01XXXXXXXXX)" inputMode="numeric" maxLength={11} value={f.phone} onChange={set('phone')} autoComplete="tel" />
        <select className="input" value={f.district} onChange={set('district')}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
        <textarea className="input" rows={3} placeholder="House, road, area, thana" maxLength={300} value={f.address} onChange={set('address')} />
        <fieldset className="space-y-2 pt-2">
          <legend className="mb-1 text-sm font-medium">Payment</legend>
          <label className="flex items-center gap-2 rounded-md border border-ink/20 bg-white p-3 text-sm"><input type="radio" checked={f.payment === 'cod'} onChange={() => setF({ ...f, payment: 'cod' })} /> Cash on delivery</label>
          <label className="flex items-center gap-2 rounded-md border border-ink/20 bg-white p-3 text-sm"><input type="radio" checked={f.payment === 'bkash'} onChange={() => setF({ ...f, payment: 'bkash' })} /> bKash (send money, then enter TrxID)</label>
          {f.payment === 'bkash' && <div className="rounded-md bg-volt/30 p-3 text-sm"><p>Send <b>{taka(subtotal + deliveryFee(subtotal, f.district) - off)}</b> via <b>Send Money</b> to <b>{import.meta.env.VITE_BKASH_NUMBER || '01XXXXXXXXX'}</b>, then paste the TrxID:</p><input className="input mt-2" placeholder="TrxID" maxLength={12} value={f.trx} onChange={set('trx')} /></div>}
        </fieldset>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn w-full sm:w-auto" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
        {!hasSupabase && <p className="text-xs text-ink/50">Demo mode: orders are saved only in this browser.</p>}
      </div>
      <Summary district={f.district} />
    </form>
  )
}
