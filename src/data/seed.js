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
const shirtDesc = 'Soft cotton-blend shirt with a relaxed fit, chest pocket and clean vertical stripes. Easy to wear to work or on weekends.'
const palazzoDesc = 'Wide-leg palazzo pants in a light, breathable weave with a tie waist. Comfortable all day.'
const jacketDesc = 'Boxy check jacket with button front and patch pockets. Layer it over tees and dresses.'
const tunicDesc = 'Flared tunic with hand-style floral embroidery at the neckline and cuffs.'
const kurtiDesc = 'Straight-cut kurti with fine thread embroidery on the placket. Lightweight and elegant.'
const frockDesc = 'Cute layered frock with a tie waist and embroidered chest detail. Soft fabric kids can play in.'
export const SEED = [
  make('striped-casual-shirt-cream', 'Striped Casual Shirt – Cream', 'men', 'Shirts', 1390, 1790, shirtDesc,
    { is_new: true, is_best: true }, [['Cream', '#EFE9DC', 'shirt-cream']]),
  make('striped-casual-shirt-grey', 'Striped Casual Shirt – Grey', 'men', 'Shirts', 1390, 1790, shirtDesc,
    { is_new: true, is_best: true }, [['Grey', '#9A9A94', 'shirt-grey']]),
  make('striped-casual-shirt-olive', 'Striped Casual Shirt – Olive', 'men', 'Shirts', 1390, 1790, shirtDesc,
    { is_new: true, is_best: true }, [['Olive', '#8C8F6A', 'shirt-olive']]),
  make('striped-casual-shirt-rose', 'Striped Casual Shirt – Rose', 'men', 'Shirts', 1390, 1790, shirtDesc,
    { is_new: true, is_best: true }, [['Rose', '#D9A5A0', 'shirt-rose']]),
  make('striped-casual-shirt-sky-blue', 'Striped Casual Shirt – Sky Blue', 'men', 'Shirts', 1390, 1790, shirtDesc,
    { is_new: true, is_best: true }, [['Sky Blue', '#A9B8DA', 'shirt-blue']]),

  make('tie-waist-palazzo-blush', 'Tie-Waist Palazzo Pants – Blush', 'women', 'Pants', 1090, 1390, palazzoDesc,
    { is_new: true, is_best: true }, [['Blush', '#F2BFC9', 'pants-pink']]),
  make('tie-waist-palazzo-mint', 'Tie-Waist Palazzo Pants – Mint', 'women', 'Pants', 1090, 1390, palazzoDesc,
    { is_new: true, is_best: true }, [['Mint', '#A8DCCB', 'pants-mint']]),
  make('tie-waist-palazzo-maroon', 'Tie-Waist Palazzo Pants – Maroon', 'women', 'Pants', 1090, 1390, palazzoDesc,
    { is_new: true, is_best: true }, [['Maroon', '#6E1F2B', 'pants-maroon']]),

  make('check-boxy-jacket-charcoal', 'Check Boxy Jacket – Charcoal', 'women', 'Jackets', 1990, 2490, jacketDesc,
    { is_new: true }, [['Charcoal', '#4A4D52', 'jacket-charcoal']]),
  make('check-boxy-jacket-beige', 'Check Boxy Jacket – Beige', 'women', 'Jackets', 1990, 2490, jacketDesc,
    { is_new: true }, [['Beige', '#D9D0BC', 'jacket-beige']]),
  make('check-boxy-jacket-sky', 'Check Boxy Jacket – Sky', 'women', 'Jackets', 1990, 2490, jacketDesc,
    { is_new: true }, [['Sky', '#BCD3E0', 'jacket-sky']]),
  make('check-boxy-jacket-navy', 'Check Boxy Jacket – Navy', 'women', 'Jackets', 1990, 2490, jacketDesc,
    { is_new: true }, [['Navy', '#3C4258', 'jacket-navy']]),

  make('floral-embroidered-tunic-lilac', 'Floral Embroidered Tunic – Lilac', 'women', 'Tops', 1290, 1590, tunicDesc,
    { is_best: true }, [['Lilac', '#B08AC9', 'tunic-purple']]),
  make('floral-embroidered-tunic-pink', 'Floral Embroidered Tunic – Pink', 'women', 'Tops', 1290, 1590, tunicDesc,
    { is_best: true }, [['Pink', '#E8C1D4', 'tunic-pink']]),

  make('embroidered-neck-kurti-sand', 'Embroidered Neck Kurti – Sand', 'women', 'Tops', 1190, 1490, kurtiDesc,
    { is_new: true }, [['Sand', '#F0D98A', 'kurti-yellow']]),
  make('embroidered-neck-kurti-sage', 'Embroidered Neck Kurti – Sage', 'women', 'Tops', 1190, 1490, kurtiDesc,
    { is_new: true }, [['Sage', '#A9C99A', 'kurti-green']]),

  make('layered-kids-frock-mustard', 'Layered Kids Frock – Mustard', 'kids', 'Sets', 1450, 1850, frockDesc,
    { is_best: true }, [['Mustard', '#D4A82A', 'kfrock-mustard']]),
  make('layered-kids-frock-beige', 'Layered Kids Frock – Beige', 'kids', 'Sets', 1450, 1850, frockDesc,
    { is_best: true }, [['Beige', '#CBBFA4', 'kfrock-beige']]),
  make('layered-kids-frock-sage', 'Layered Kids Frock – Sage', 'kids', 'Sets', 1450, 1850, frockDesc,
    { is_best: true }, [['Sage', '#9DB5A5', 'kfrock-sage']]),
]
export const BRANDS = [{ name: 'Zero Plus', slug: 'zero-plus', description: 'Everyday fashion for men, women and kids.' }]
export const CATEGORIES = [
  { slug: 'men', name: 'Men', subs: ['T-shirts', 'Shirts', 'Jeans', 'Hoodies', 'Jackets', 'Pants'] },
  { slug: 'women', name: 'Women', subs: ['Tops', 'Dresses', 'Jeans', 'Hoodies', 'Jackets', 'Skirts', 'Pants'] },
  { slug: 'kids', name: 'Kids', subs: ['T-shirts', 'Shirts', 'Pants', 'Sets', 'Hoodies', 'Jackets'] },
]
