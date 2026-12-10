// Demo catalogue (used when Supabase env vars are empty, and to generate supabase/seed.sql).
// Prices are PLACEHOLDERS (BDT) — edit before launch.
const sizes = {
  kids: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
  women: ['S', 'M', 'L', 'XL'],
  men: ['M', 'L', 'XL', 'XXL'],
}
const stock = 20
function make(slug, name, cat, sub, price, orig, desc, flags, colors) {
  const variants = [], images = []
  colors.forEach(([color, hex, img]) => {
    images.push({ url: `/products/${img}.jpg`, color })
    sizes[cat].forEach((size) =>
      variants.push({ id: `${slug}|${color}|${size}`, size, color, color_hex: hex, stock })
    )
  })
  return { id: slug, slug, name, brand: 'Zero Plus', category: cat, subcategory: sub, price, original_price: orig, description: desc, ...flags, images, variants }
}
export const SEED = [
  make('striped-casual-shirt', 'Striped Casual Shirt', 'men', 'Shirts', 1390, 1790,
    'Soft cotton-blend shirt with a relaxed fit, chest pocket and clean vertical stripes. Easy to wear to work or on weekends.',
    { is_new: true, is_best: true },
    [['Cream', '#EFE9DC', 'shirt-cream'], ['Grey', '#9A9A94', 'shirt-grey'], ['Olive', '#8C8F6A', 'shirt-olive'], ['Rose', '#D9A5A0', 'shirt-rose'], ['Sky Blue', '#A9B8DA', 'shirt-blue']]),
  make('tie-waist-palazzo', 'Tie-Waist Palazzo Pants', 'women', 'Pants', 1090, 1390,
    'Wide-leg palazzo pants in a light, breathable weave with a tie waist. Comfortable all day.',
    { is_new: true, is_best: true },
    [['Blush', '#F2BFC9', 'pants-pink'], ['Mint', '#A8DCCB', 'pants-mint'], ['Maroon', '#6E1F2B', 'pants-maroon']]),
  make('check-boxy-jacket', 'Check Boxy Jacket', 'women', 'Jackets', 1990, 2490,
    'Boxy check jacket with button front and patch pockets. Layer it over tees and dresses.',
    { is_new: true },
    [['Charcoal', '#4A4D52', 'jacket-charcoal'], ['Beige', '#D9D0BC', 'jacket-beige'], ['Sky', '#BCD3E0', 'jacket-sky'], ['Navy', '#3C4258', 'jacket-navy']]),
  make('floral-embroidered-tunic', 'Floral Embroidered Tunic', 'women', 'Tops', 1290, 1590,
    'Flared tunic with hand-style floral embroidery at the neckline and cuffs.',
    { is_best: true },
    [['Lilac', '#B08AC9', 'tunic-purple'], ['Pink', '#E8C1D4', 'tunic-pink']]),
  make('embroidered-neck-kurti', 'Embroidered Neck Kurti', 'women', 'Tops', 1190, 1490,
    'Straight-cut kurti with fine thread embroidery on the placket. Lightweight and elegant.',
    { is_new: true },
    [['Sand', '#F0D98A', 'kurti-yellow'], ['Sage', '#A9C99A', 'kurti-green']]),
  make('layered-kids-frock', 'Layered Kids Frock', 'kids', 'Sets', 1450, 1850,
    'Cute layered frock with a tie waist and embroidered chest detail. Soft fabric kids can play in.',
    { is_best: true },
    [['Mustard', '#D4A82A', 'kfrock-mustard'], ['Beige', '#CBBFA4', 'kfrock-beige'], ['Sage', '#9DB5A5', 'kfrock-sage']]),
]
export const BRANDS = [{ name: 'Zero Plus', slug: 'zero-plus', description: 'Everyday fashion for men, women and kids.' }]
export const CATEGORIES = [
  { slug: 'men', name: 'Men', subs: ['T-shirts', 'Shirts', 'Jeans', 'Hoodies', 'Jackets', 'Pants'] },
  { slug: 'women', name: 'Women', subs: ['Tops', 'Dresses', 'Jeans', 'Hoodies', 'Jackets', 'Skirts', 'Pants'] },
  { slug: 'kids', name: 'Kids', subs: ['T-shirts', 'Shirts', 'Pants', 'Sets', 'Hoodies', 'Jackets'] },
]
