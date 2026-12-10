import { supabase, hasSupabase } from './supabase'
import { SEED, CATEGORIES, BRANDS } from '../data/seed'

export const taka = (n) => '৳' + Number(n).toLocaleString('en-US')
export const discount = (p) => (p.original_price > p.price ? Math.round((1 - p.price / p.original_price) * 100) : 0)
export const DELIVERY = { insideDhaka: 70, outside: 120, freeOver: 3000 }
export const deliveryFee = (subtotal, district) =>
  subtotal >= DELIVERY.freeOver || subtotal === 0 ? 0 : district === 'Dhaka' ? DELIVERY.insideDhaka : DELIVERY.outside

const normalize = (r) => ({
  id: r.id, slug: r.slug, name: r.name, description: r.description, price: r.price, original_price: r.original_price,
  is_new: r.is_new, is_best: r.is_best, is_active: r.is_active,
  brand: r.brands?.name, category: r.categories?.slug, subcategory: r.subcategories?.name,
  images: (r.product_images || []).sort((a, b) => a.sort - b.sort),
  variants: r.product_variants || [],
})

export async function getProducts() {
  if (!hasSupabase) return SEED
  const { data, error } = await supabase
    .from('products')
    .select('*, brands(name), categories(slug), subcategories(name), product_images(url,color,sort), product_variants(id,size,color,color_hex,stock)')
    .eq('is_active', true).order('created_at', { ascending: false })
  if (error) throw error
  return data.map(normalize)
}
export async function getBrands() {
  if (!hasSupabase) return BRANDS
  const { data } = await supabase.from('brands').select('*').order('name')
  return data || []
}
export async function getBanners() {
  if (!hasSupabase) return []
  const { data } = await supabase.from('banners').select('*').eq('is_active', true).order('sort').limit(3)
  return data || []
}
export async function checkCoupon(code, subtotal) {
  const c = code.trim().toUpperCase()
  if (!c) return null
  if (!hasSupabase) return c === 'WELCOME10' ? 10 : null
  const { data, error } = await supabase.rpc('check_coupon', { p_code: c, p_subtotal: subtotal })
  if (error) throw new Error(error.message.includes('permission') ? 'Please log in to use a coupon.' : error.message)
  return data
}
export { CATEGORIES }

// Server computes the real prices & stock. The browser only sends variant ids + quantities.
export async function placeOrder({ items, name, phone, address, district, payment, trx, coupon }) {
  const lines = items.map((i) => ({ variant_id: i.variantId, qty: i.qty }))
  if (!hasSupabase) {
    const orders = JSON.parse(localStorage.getItem('zp_demo_orders') || '[]')
    const no = 'ZP-' + Date.now().toString().slice(-6)
    orders.unshift({ order_no: no, name, phone, address, district, payment, items, created_at: new Date().toISOString(), status: 'pending' })
    localStorage.setItem('zp_demo_orders', JSON.stringify(orders))
    return { order_no: no }
  }
  const { data, error } = await supabase.rpc('place_order', {
    p_items: lines, p_name: name, p_phone: phone, p_address: address, p_district: district, p_payment: payment,
    p_trx: trx || null, p_coupon: coupon || null,
  })
  if (error) throw new Error(error.message)
  return data
}
export async function myOrders(userId) {
  if (!hasSupabase) return JSON.parse(localStorage.getItem('zp_demo_orders') || '[]')
  const { data, error } = await supabase.from('orders').select('*, order_items(*)').eq('user_id', userId).order('created_at', { ascending: false })
  if (error) throw error
  return data
}
