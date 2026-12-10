import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { taka } from '../lib/api'

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']
const TABS = ['overview', 'orders', 'products', 'customers', 'coupons', 'reviews', 'banners']

async function uploadImage(file, folder) {
  if (!file || file.size > 3_000_000 || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Choose a jpg/png/webp image under 3 MB.')
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg')
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  const up = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type })
  if (up.error) throw up.error
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
}
const sku = (...a) => a.join('-').toUpperCase().replace(/[^A-Z0-9]+/g, '-')

export default function Admin() {
  const [tab, setTab] = useState('overview')
  const View = { overview: Overview, orders: Orders, products: Products, customers: Customers, coupons: Coupons, reviews: Reviews, banners: Banners }[tab]
  return (
    <div className="wrap py-10">
      <h1 className="text-3xl font-bold">Admin</h1>
      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-ink/10">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap px-4 py-2 text-sm capitalize ${tab === t ? 'border-b-2 border-ink font-semibold' : 'text-ink/50'}`}>{t}</button>)}
      </div>
      <div className="mt-6"><View /></div>
    </div>
  )
}

function Overview() {
  const [o, setO] = useState([])
  const [low, setLow] = useState(0)
  const [pending, setPending] = useState(0)
  useEffect(() => {
    supabase.from('orders').select('total,status,created_at').then(({ data }) => setO(data || []))
    supabase.from('product_variants').select('id', { count: 'exact', head: true }).lte('stock', 2).then(({ count }) => setLow(count || 0))
    supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('approved', false).then(({ count }) => setPending(count || 0))
  }, [])
  const live = o.filter((x) => x.status !== 'cancelled')
  const today = new Date().toDateString()
  const cards = [
    ['Orders', o.length], ['Pending orders', o.filter((x) => x.status === 'pending').length],
    ['Orders today', o.filter((x) => new Date(x.created_at).toDateString() === today).length],
    ['Revenue (excl. cancelled)', taka(live.reduce((s, x) => s + x.total, 0))],
    ['Low stock (≤2) variants', low], ['Reviews to approve', pending],
  ]
  return <div className="grid gap-4 sm:grid-cols-3">{cards.map(([a, b]) => <div key={a} className="rounded-lg bg-white p-5"><p className="text-sm text-ink/50">{a}</p><p className="mt-1 text-3xl font-bold">{b}</p></div>)}</div>
}

function Orders() {
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('')
  const [q, setQ] = useState('')
  const load = () => supabase.from('orders').select('*, order_items(*), payments(*)').order('created_at', { ascending: false }).limit(200).then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])
  const setStatus = async (id, status) => {
    if (status === 'cancelled' && !window.confirm('Cancel this order? (Stock is NOT restored automatically — add it back in Products.)')) return
    await supabase.from('orders').update({ status }).eq('id', id); load()
  }
  const paid = async (id) => { await supabase.from('payments').update({ status: 'paid' }).eq('order_id', id); load() }
  const list = rows.filter((o) => (!filter || o.status === filter) && (!q || (o.order_no + o.customer_name + o.phone).toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2"><select className="input !w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <input className="input !w-auto" placeholder="Order no / name / phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list.map((o) => (
        <div key={o.id} className="mb-3 rounded-lg bg-white p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><b>{o.order_no}</b><span>{new Date(o.created_at).toLocaleString()}</span><b>{taka(o.total)}</b>
            <select className="input !w-auto" value={o.status} onChange={(e) => setStatus(o.id, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <p className="mt-1">{o.customer_name} · <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a> · {o.district}</p><p className="text-ink/60">{o.address}</p>
          <ul className="mt-2">{o.order_items.map((i) => <li key={i.id}>{i.quantity}× {i.product_name} — {i.color}, {i.size} @ {taka(i.unit_price)}</li>)}</ul>
          <p className="mt-1 text-ink/60">Subtotal {taka(o.subtotal)} · Delivery {taka(o.delivery_fee)}{o.discount ? ` · Discount -${taka(o.discount)}` : ''}</p>
          {o.payments?.map((p) => <p key={p.id} className="mt-1">Payment: {p.method} · <b>{p.status}</b>{p.trx_id ? ` · TrxID ${p.trx_id}` : ''} {p.status !== 'paid' && <button className="ml-2 underline" onClick={() => paid(o.id)}>Mark paid</button>}</p>)}
        </div>))}
      {!list.length && <p>No orders.</p>}
    </>
  )
}

function ColourForm({ productId, slug, onDone, defaultSizes = 'S,M,L,XL' }) {
  const [c, setC] = useState({ color: '', hex: '#000000', sizes: defaultSizes, stock: 5 })
  const [file, setFile] = useState(null)
  const [msg, setMsg] = useState('')
  const submit = async (e) => {
    e.preventDefault(); setMsg('Saving…')
    try {
      const url = await uploadImage(file, slug)
      const img = await supabase.from('product_images').insert({ product_id: productId, url, color: c.color.trim(), sort: 0 }); if (img.error) throw img.error
      const vs = c.sizes.split(',').map((s) => s.trim()).filter(Boolean).map((size) => ({ product_id: productId, size, color: c.color.trim(), color_hex: c.hex, sku: sku(slug, c.color, size), stock: Math.max(0, Number(c.stock) || 0) }))
      const r = await supabase.from('product_variants').insert(vs); if (r.error) throw r.error
      setMsg('Colour added.'); setC({ ...c, color: '' }); setFile(null); onDone?.()
    } catch (ex) { setMsg(ex.message) }
  }
  return (
    <form onSubmit={submit} className="mt-3 space-y-2 rounded border border-ink/10 p-3">
      <p className="font-medium">Add colour</p>
      <div className="flex gap-2"><input className="input" placeholder="Colour name" value={c.color} onChange={(e) => setC({ ...c, color: e.target.value })} required maxLength={30} /><input type="color" className="h-10 w-14" value={c.hex} onChange={(e) => setC({ ...c, hex: e.target.value })} /></div>
      <div className="flex gap-2"><input className="input" placeholder="Sizes (comma separated)" value={c.sizes} onChange={(e) => setC({ ...c, sizes: e.target.value })} /><input className="input !w-20" type="number" min="0" title="Stock per size" value={c.stock} onChange={(e) => setC({ ...c, stock: e.target.value })} /></div>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0])} required />
      <button className="btn-line !py-2">Add colour</button>{msg && <p>{msg}</p>}
    </form>
  )
}

function Products() {
  const [rows, setRows] = useState([])
  const [brands, setBrands] = useState([])
  const [cats, setCats] = useState([])
  const [subs, setSubs] = useState([])
  const [open, setOpen] = useState(null)
  const [f, setF] = useState({ name: '', brand: '', cat: '', sub: '', price: '', orig: '', desc: '', sizes: 'S,M,L,XL', color: '', hex: '#000000', stock: 5 })
  const [file, setFile] = useState(null)
  const [msg, setMsg] = useState('')
  const load = () => supabase.from('products').select('id,slug,name,description,price,original_price,is_active,is_new,is_best,product_images(id,url,color,sort),product_variants(id,size,color,stock)').order('created_at', { ascending: false }).then(({ data }) => setRows(data || []))
  useEffect(() => { load(); supabase.from('brands').select('*').then(({ data }) => setBrands(data || [])); supabase.from('categories').select('*').then(({ data }) => setCats(data || [])); supabase.from('subcategories').select('*').then(({ data }) => setSubs(data || [])) }, [])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const create = async (e) => {
    e.preventDefault(); setMsg('Saving…')
    try {
      const slug = f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36)
      const url = await uploadImage(file, slug)
      const { data: p, error } = await supabase.from('products').insert({ slug, name: f.name.trim(), description: f.desc, brand_id: f.brand, category_id: f.cat, subcategory_id: f.sub || null, price: Number(f.price), original_price: Number(f.orig || f.price), is_new: true }).select().single()
      if (error) throw error
      await supabase.from('product_images').insert({ product_id: p.id, url, color: f.color.trim(), sort: 0 })
      const vs = f.sizes.split(',').map((s) => s.trim()).filter(Boolean).map((size) => ({ product_id: p.id, size, color: f.color.trim(), color_hex: f.hex, sku: sku(slug, f.color, size), stock: Math.max(0, Number(f.stock) || 0) }))
      const r = await supabase.from('product_variants').insert(vs); if (r.error) throw r.error
      setMsg('Product added. Use "Add colour" on it for more colours.'); load()
    } catch (ex) { setMsg(ex.message) }
  }
  const upd = (table, id, patch) => supabase.from(table).update(patch).eq('id', id).then(load)
  const remove = async (p) => { if (window.confirm(`Delete "${p.name}"? Old orders keep their saved copy of the item. Hiding is safer.`)) { await supabase.from('products').delete().eq('id', p.id); load() } }
  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <form onSubmit={create} className="h-fit space-y-2 rounded-lg bg-white p-4 text-sm lg:order-2">
        <h2 className="font-display text-lg font-semibold">Add product</h2>
        <input className="input" placeholder="Name" value={f.name} onChange={set('name')} required maxLength={120} />
        <select className="input" value={f.brand} onChange={set('brand')} required><option value="">Brand</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <select className="input" value={f.cat} onChange={set('cat')} required><option value="">Category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className="input" value={f.sub} onChange={set('sub')}><option value="">Subcategory</option>{subs.filter((s) => s.category_id === f.cat).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <div className="flex gap-2"><input className="input" type="number" min="1" placeholder="Price" value={f.price} onChange={set('price')} required /><input className="input" type="number" min="1" placeholder="Original" value={f.orig} onChange={set('orig')} /></div>
        <textarea className="input" rows={3} placeholder="Description" value={f.desc} onChange={set('desc')} maxLength={2000} />
        <input className="input" placeholder="Sizes (comma separated)" value={f.sizes} onChange={set('sizes')} />
        <div className="flex gap-2"><input className="input" placeholder="Colour name" value={f.color} onChange={set('color')} required /><input type="color" className="h-10 w-14" value={f.hex} onChange={set('hex')} /><input className="input !w-20" type="number" min="0" value={f.stock} onChange={set('stock')} title="Stock per size" /></div>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0])} required />
        <button className="btn w-full">Add</button>{msg && <p>{msg}</p>}
      </form>
      <div className="space-y-3 lg:col-span-2">
        {rows.map((p) => {
          const images = [...(p.product_images || [])].sort((a, b) => a.sort - b.sort)
          const cover = images[0]?.url || '/logo.jpg'
          return (
            <div key={p.id} className="rounded-lg bg-white p-4 text-sm">
              <div className="flex gap-4">
                <img src={cover} alt={p.name} className="h-24 w-20 shrink-0 rounded bg-fog object-cover" onError={(e) => { e.currentTarget.src = '/logo.jpg' }} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2"><b>{p.name}{!p.is_active && <i className="ml-2 font-normal text-ink/50">(hidden)</i>}</b><span>{taka(p.price)}</span>
                    <span className="flex gap-3"><button className="underline" onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? 'Close' : 'Edit'}</button>
                      <button className="underline" onClick={() => upd('products', p.id, { is_active: !p.is_active })}>{p.is_active ? 'Hide' : 'Show'}</button>
                      <button className="text-red-600 underline" onClick={() => remove(p)}>Delete</button></span></div>
                  <div className="mt-2 flex flex-wrap gap-2">{p.product_variants.map((v) => <label key={v.id} className="flex items-center gap-1 rounded border border-ink/10 px-2 py-1">{v.color} {v.size}<input type="number" min="0" className="w-14 border-b" defaultValue={v.stock} onBlur={(e) => Number(e.target.value) !== v.stock && upd('product_variants', v.id, { stock: Math.max(0, Number(e.target.value) || 0) })} /></label>)}</div>
                  {images.length > 1 && <div className="mt-2 flex gap-1">{images.slice(1).map((i) => <img key={i.id} src={i.url} alt={i.color || ''} title={i.color || ''} className="h-10 w-9 rounded object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />)}</div>}
                  {open === p.id && <><EditForm p={p} onSave={load} /><ColourForm productId={p.id} slug={p.slug} onDone={load} /></>}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
function EditForm({ p, onSave }) {
  const [e, setE] = useState({ name: p.name, price: p.price, orig: p.original_price, desc: p.description || '', is_new: p.is_new, is_best: p.is_best })
  const [msg, setMsg] = useState('')
  const save = async (ev) => {
    ev.preventDefault()
    const { error } = await supabase.from('products').update({ name: e.name.trim(), price: Number(e.price), original_price: Number(e.orig), description: e.desc, is_new: e.is_new, is_best: e.is_best }).eq('id', p.id)
    setMsg(error ? error.message : 'Saved'); onSave()
  }
  return (
    <form onSubmit={save} className="mt-3 space-y-2 rounded border border-ink/10 p-3">
      <input className="input" value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} required maxLength={120} />
      <div className="flex gap-2"><input className="input" type="number" min="1" value={e.price} onChange={(x) => setE({ ...e, price: x.target.value })} /><input className="input" type="number" min="1" value={e.orig} onChange={(x) => setE({ ...e, orig: x.target.value })} /></div>
      <textarea className="input" rows={3} value={e.desc} onChange={(x) => setE({ ...e, desc: x.target.value })} maxLength={2000} />
      <label className="mr-4"><input type="checkbox" checked={!!e.is_new} onChange={(x) => setE({ ...e, is_new: x.target.checked })} /> New arrival</label>
      <label><input type="checkbox" checked={!!e.is_best} onChange={(x) => setE({ ...e, is_best: x.target.checked })} /> Best seller</label>
      <div><button className="btn !py-2">Save changes</button> {msg}</div>
    </form>
  )
}

function Customers() {
  const [rows, setRows] = useState([])
  useEffect(() => { supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(300).then(({ data }) => setRows(data || [])) }, [])
  return <div className="overflow-x-auto rounded-lg bg-white"><table className="w-full text-left text-sm"><thead className="border-b border-ink/10 text-ink/50"><tr><th className="p-3">Name</th><th>Phone</th><th>Role</th><th>Joined</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-ink/5"><td className="p-3">{r.full_name || '—'}</td><td>{r.phone || '—'}</td><td>{r.role}</td><td>{new Date(r.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div>
}

function Coupons() {
  const [rows, setRows] = useState([])
  const [f, setF] = useState({ code: '', percent: 10, min: 0, exp: '' })
  const [msg, setMsg] = useState('')
  const load = () => supabase.from('coupons').select('*').then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])
  const add = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('coupons').insert({ code: f.code.trim().toUpperCase(), percent: Number(f.percent), min_subtotal: Number(f.min) || 0, expires_at: f.exp ? new Date(f.exp).toISOString() : null })
    setMsg(error ? error.message : ''); if (!error) { setF({ ...f, code: '' }); load() }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form onSubmit={add} className="h-fit space-y-2 rounded-lg bg-white p-4 text-sm"><h2 className="font-display text-lg font-semibold">New coupon</h2>
        <input className="input" placeholder="CODE" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} required maxLength={30} />
        <input className="input" type="number" min="1" max="90" placeholder="Percent off" value={f.percent} onChange={(e) => setF({ ...f, percent: e.target.value })} />
        <input className="input" type="number" min="0" placeholder="Minimum subtotal" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} />
        <input className="input" type="date" value={f.exp} onChange={(e) => setF({ ...f, exp: e.target.value })} />
        <button className="btn w-full">Create</button>{msg && <p className="text-red-600">{msg}</p>}</form>
      <div className="space-y-2 lg:col-span-2">{rows.map((c) => <div key={c.code} className="flex items-center justify-between rounded-lg bg-white p-3 text-sm"><span><b>{c.code}</b> · {c.percent}% off · min {taka(c.min_subtotal)}{c.expires_at ? ` · until ${new Date(c.expires_at).toLocaleDateString()}` : ''}{!c.active && ' · off'}</span>
        <span className="flex gap-3"><button className="underline" onClick={() => supabase.from('coupons').update({ active: !c.active }).eq('code', c.code).then(load)}>{c.active ? 'Disable' : 'Enable'}</button><button className="text-red-600 underline" onClick={() => supabase.from('coupons').delete().eq('code', c.code).then(load)}>Delete</button></span></div>)}
        {!rows.length && <p>No coupons yet.</p>}</div>
    </div>
  )
}

function Reviews() {
  const [rows, setRows] = useState([])
  const load = () => supabase.from('reviews').select('*, products(name)').order('approved').order('created_at', { ascending: false }).limit(100).then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])
  return <div className="space-y-2">{rows.map((r) => <div key={r.id} className="rounded-lg bg-white p-3 text-sm"><p><b>{r.products?.name}</b> · {'★'.repeat(r.rating)} · {r.reviewer_name || 'Customer'} · {r.approved ? 'approved' : <b className="text-red-600">pending</b>}</p><p className="text-ink/70">{r.body}</p>
    <p className="mt-1 flex gap-3">{!r.approved && <button className="underline" onClick={() => supabase.from('reviews').update({ approved: true }).eq('id', r.id).then(load)}>Approve</button>}<button className="text-red-600 underline" onClick={() => supabase.from('reviews').delete().eq('id', r.id).then(load)}>Delete</button></p></div>)}
    {!rows.length && <p>No reviews yet.</p>}</div>
}

function Banners() {
  const [rows, setRows] = useState([])
  const [f, setF] = useState({ title: '', link: '/shop' })
  const [file, setFile] = useState(null)
  const [msg, setMsg] = useState('')
  const load = () => supabase.from('banners').select('*').order('sort').then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])
  const add = async (e) => {
    e.preventDefault(); setMsg('Uploading…')
    try {
      const url = await uploadImage(file, 'banners')
      const { error } = await supabase.from('banners').insert({ image_url: url, title: f.title.trim(), link: f.link.startsWith('/') ? f.link : '/shop', sort: rows.length })
      if (error) throw error
      setMsg('Added.'); setFile(null); load()
    } catch (ex) { setMsg(ex.message) }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form onSubmit={add} className="h-fit space-y-2 rounded-lg bg-white p-4 text-sm"><h2 className="font-display text-lg font-semibold">New banner</h2>
        <p className="text-xs text-ink/50">Best size 1600×700. Homepage shows the first 3 active banners.</p>
        <input className="input" placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={80} />
        <input className="input" placeholder="Link inside the site, e.g. /shop?sale=1" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0])} required />
        <button className="btn w-full">Add banner</button>{msg && <p>{msg}</p>}</form>
      <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">{rows.map((b) => <div key={b.id} className="rounded-lg bg-white p-3 text-sm"><img src={b.image_url} alt="" className="aspect-[16/7] w-full rounded object-cover" /><p className="mt-2">{b.title} {!b.is_active && '(hidden)'}</p>
        <p className="flex gap-3"><button className="underline" onClick={() => supabase.from('banners').update({ is_active: !b.is_active }).eq('id', b.id).then(load)}>{b.is_active ? 'Hide' : 'Show'}</button><button className="text-red-600 underline" onClick={() => supabase.from('banners').delete().eq('id', b.id).then(load)}>Delete</button></p></div>)}</div>
    </div>
  )
}
