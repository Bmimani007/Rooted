/**
 * ROOTED data-access layer.
 * Every page reads and writes products, orders, trials, bookings, reviews and more through this module.
 * Today it is backed by a JSON seed + localStorage. To connect a real backend, re-implement these
 * functions with fetch() calls (keeping the same signatures) — no UI changes are needed.
 */
import seed from '../data/products.seed.json';
import photos from '../data/photos.json';
import type { Light, Booking, CommunityPost, Coupon, Order, Product, Review, Trial, User, SavedDesign, CollectionPlant, Article, Family } from '../types';
import { read, write, uid } from './storage';
import { COUPONS, SEED_POSTS, SEED_REVIEWS } from '../data/content';
import { ARTICLES } from '../data/articles';

// Real photos (Wikimedia Commons, see /credits) are matched to seed products by id. Products without a photo fall back to the drawn illustration.
export interface PhotoCredit { file: string; title: string; artist: string; license: string; page: string }
export const PHOTOS = photos as Record<string, PhotoCredit>;
export const photoUrl = (key: string): string | undefined => (PHOTOS[key] ? `${import.meta.env.BASE_URL}photos/${PHOTOS[key].file}` : undefined);
const withPhotos = (p: Product): Product => {
  if (p.images.length) return p;
  const imgs = p.family === 'bundle' ? (p.bundle?.items ?? []).map((i) => photoUrl(i.productId)).filter((x): x is string => !!x).slice(0, 3) : [photoUrl(p.id)].filter((x): x is string => !!x);
  return imgs.length ? { ...p, images: imgs } : p;
};
/** Credit for the photo shown first on a product, if it is one of the bundled Commons photos. */
/** The half-size copy of a bundled photo (photos/sm/), for tiles and cards. */
export const smallPhoto = (url?: string) => url?.replace(/photos\/([^/]+\.webp)$/, 'photos/sm/$1');
export const photoCredit = (p: Product): PhotoCredit | undefined => {
  const src = p.images[0]; if (!src) return undefined;
  const m = src.match(/photos\/([^/.]+)\.webp$/); return m ? PHOTOS[m[1]] : undefined;
};
const SEED = (seed as unknown as Product[]).map(withPhotos);
/** A real photo of a product drawn with the same illustration type, for blog and community cards. */
export const photoForArt = (type?: string): string | undefined => (type ? SEED.find((p) => p.art.type === type && p.images[0])?.images[0] : undefined);

// ---------------- Products ----------------
interface ProductOverrides { custom: Record<string, Product>; deleted: string[]; extraCategories: { slug: string; label: string; family: Family }[] }
const ov = () => read<ProductOverrides>('products', { custom: {}, deleted: [], extraCategories: [] });
let cache: { stamp: string; list: Product[] } | null = null;

export function getAllProducts(opts: { includeDrafts?: boolean } = {}): Product[] {
  const o = ov();
  const stamp = JSON.stringify([Object.keys(o.custom).length, o.deleted.length, Object.values(o.custom).map((p) => p.id + p.status + p.price + p.stock + p.name + p.images.length).join()]);
  if (!cache || cache.stamp !== stamp) {
    const merged = SEED.filter((p) => !o.deleted.includes(p.id)).map((p) => (o.custom[p.id] ? withPhotos(o.custom[p.id]) : p));
    const added = Object.values(o.custom).filter((p) => !SEED.some((s) => s.id === p.id) && !o.deleted.includes(p.id));
    cache = { stamp, list: [...added.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), ...merged] };
  }
  return opts.includeDrafts ? cache.list : cache.list.filter((p) => p.status === 'published');
}
export const getProduct = (idOrSlug: string) => getAllProducts({ includeDrafts: true }).find((p) => p.id === idOrSlug || p.slug === idOrSlug);
export const effectivePrice = (p: Product, variantId?: string) => {
  const v = p.variants.find((x) => x.id === variantId);
  if (v) return v.price;
  return p.salePrice ?? p.price;
};
export const isTrialEligible = (p: Product) => !!p.plant && p.plant.availability !== 'sale' && p.stock > 0;
export const isChemical = (p: Product) => p.accessory?.nature === 'chemical';
export const isOrganic = (p: Product) => p.accessory?.nature === 'organic';

export function saveProduct(p: Product) {
  const o = ov();
  o.custom[p.id] = p;
  write('products', o);
}
export function createProduct(partial: Omit<Product, 'id' | 'sku' | 'createdAt' | 'rating' | 'reviewCount'>): Product {
  const all = getAllProducts({ includeDrafts: true });
  let slug = partial.slug || slugify(partial.name);
  while (all.some((p) => p.slug === slug)) slug += '-2';
  const p: Product = { ...partial, slug, id: uid('u'), sku: generateSku(partial.family), createdAt: new Date().toISOString(), rating: 0, reviewCount: 0 };
  saveProduct(p);
  return p;
}
export function deleteProducts(ids: string[]) {
  const o = ov();
  ids.forEach((id) => {
    if (SEED.some((s) => s.id === id)) o.deleted.push(id);
    delete o.custom[id];
  });
  write('products', o);
}
export function duplicateProduct(id: string) {
  const p = getProduct(id);
  if (!p) return;
  const { id: _i, sku: _s, createdAt: _c, rating: _r, reviewCount: _rc, ...rest } = p;
  return createProduct({ ...rest, name: p.name + ' (copy)', slug: '', status: 'draft' });
}
export function bulkUpdate(ids: string[], fn: (p: Product) => Product) {
  const o = ov();
  ids.forEach((id) => { const p = getProduct(id); if (p) o.custom[id] = fn(structuredClone(p)); });
  write('products', o);
}
export function getExtraCategories() { return ov().extraCategories; }
export function addCategory(label: string, family: Family) {
  const o = ov();
  const slug = slugify(label);
  if (!o.extraCategories.some((c) => c.slug === slug)) o.extraCategories.push({ slug, label, family });
  write('products', o);
  return slug;
}
export function resetCatalogue() { write('products', { custom: {}, deleted: [], extraCategories: [] }); }

export const slugify = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function generateSku(family: Family) {
  const prefix = { plant: 'PL', accessory: 'AC', seed: 'SD', bundle: 'BN' }[family];
  const n = getAllProducts({ includeDrafts: true }).filter((p) => p.family === family).length + 1;
  return `RT-${prefix}-${String(1000 + n)}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`;
}

export function searchProducts(q: string, list = getAllProducts()): Product[] {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return list
    .map((p) => {
      const hay = [p.name, p.category, ...p.subcategories, ...p.tags, p.plant?.botanicalName, p.brand, p.shortDescription].join(' ').toLowerCase();
      let score = 0;
      for (const t of terms) { if (p.name.toLowerCase().includes(t)) score += 3; else if (hay.includes(t)) score += 1; else return null; }
      return { p, score: score + (p.bestSeller ? 0.5 : 0) };
    })
    .filter(Boolean)
    .sort((a, b) => b!.score - a!.score)
    .map((x) => x!.p);
}

// Path helpers (clean URLs: /shop/plants/indoor/snake-plant)
const FAMILY_PATH: Record<Family, string> = { plant: 'plants', accessory: 'accessories', seed: 'seeds', bundle: 'bundles' };
export const productPath = (p: Product) => p.family === 'bundle' ? `/shop/bundles/${p.slug}` : `/shop/${FAMILY_PATH[p.family]}/${p.category}/${p.slug}`;
export const familyFromPath = (seg: string): Family | undefined => (Object.entries(FAMILY_PATH).find(([, v]) => v === seg)?.[0] as Family | undefined);

// ---------------- Generic collections ----------------
function collection<T extends { id: string }>(key: string, seedFn: () => T[] = () => []) {
  const all = (): T[] => read<T[] | null>(key, null) ?? seedFn();
  return {
    all,
    get: (id: string) => all().find((x) => x.id === id),
    add: (item: T) => { write(key, [item, ...all()]); return item; },
    update: (id: string, patch: Partial<T>) => write(key, all().map((x) => (x.id === id ? { ...x, ...patch } : x))),
    remove: (id: string) => write(key, all().filter((x) => x.id !== id)),
    set: (items: T[]) => write(key, items),
  };
}

export const orders = collection<Order>('orders', () => [
  { id: 'RT-24A7F1', createdAt: '2026-11-30T10:20:00Z', email: 'demo@rooted.in', lines: [{ productId: SEED[0].id, name: SEED[0].name, variant: 'Small (4" pot)', qty: 1, price: SEED[0].price, mode: 'buy' }], subtotal: SEED[0].price, discount: 0, delivery: 79, total: SEED[0].price + 79, address: { name: 'Riya Sharma', phone: '9876500000', line1: 'Flat 302, Green Residency, Madhapur', city: 'Hyderabad', pincode: '500081' }, deliveryOption: 'Standard (2–4 days)', payment: 'UPI', status: 'Delivered', addToCollection: true },
]);
export const trials = collection<Trial>('trials');
export const bookings = collection<Booking>('bookings');
export const designs = collection<SavedDesign>('designs');
export const collectionPlants = collection<CollectionPlant>('collection');
export const posts = collection<CommunityPost>('posts', () => SEED_POSTS);
export const reviews = collection<Review>('reviews', () => SEED_REVIEWS(SEED.filter((p) => p.bestSeller || p.family === 'plant').slice(0, 16).map((p) => p.id)));
export const coupons = {
  all: () => read<Coupon[]>('coupons', COUPONS),
  set: (c: Coupon[]) => write('coupons', c),
};
export const articles = {
  all: () => read<Article[]>('articles', ARTICLES),
  set: (a: Article[]) => write('articles', a),
  get: (slug: string) => read<Article[]>('articles', ARTICLES).find((a) => a.slug === slug),
};

export function validateCoupon(code: string, subtotal: number): { ok: boolean; message: string; discount: number; code?: string } {
  const c = coupons.all().find((x) => x.code.toLowerCase() === code.trim().toLowerCase());
  if (!c) return { ok: false, message: 'That code is not valid.', discount: 0 };
  if (!c.active) return { ok: false, message: 'This code has expired.', discount: 0 };
  if (subtotal < c.minOrder) return { ok: false, message: `Add ₹${(c.minOrder - subtotal).toLocaleString('en-IN')} more to use this code.`, discount: 0 };
  const discount = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value;
  return { ok: true, message: `${c.code} applied: ${c.description}`, discount, code: c.code };
}

export const productReviews = (productId: string) => reviews.all().filter((r) => r.productId === productId && r.status === 'approved');

// ---------------- Users (mock auth) ----------------
export const ADMIN = { email: 'admin@rooted.in', password: 'rooted123' };
export const users = collection<User & { id: string }>('users', () => [
  { id: 'demo@rooted.in', email: 'demo@rooted.in', name: 'Riya Sharma', createdAt: '2026-10-02T09:00:00Z' },
  { id: 'arjun@example.com', email: 'arjun@example.com', name: 'Arjun Mehta', createdAt: '2026-11-11T09:00:00Z' },
  { id: 'sneha@example.com', email: 'sneha@example.com', name: 'Sneha Patil', createdAt: '2026-11-20T09:00:00Z' },
]);

// ---------------- CSV import / export ----------------
export const CSV_COLUMNS = ['name', 'family', 'category', 'price', 'sale_price', 'stock', 'status', 'short_description', 'description', 'image_url', 'tags',
  'light', 'water', 'maintenance', 'pet_safe', 'availability', 'trial_days', 'trial_deposit', 'botanical_name',
  'material', 'nature', 'brand', 'dimensions', 'colour', 'germination_days', 'sowing_season', 'sunlight', 'seeds_per_packet', 'difficulty'];

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
const csvEsc = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function productsToCsv(list: Product[]) {
  const lines = [CSV_COLUMNS.join(',')];
  list.forEach((p) => lines.push([p.name, p.family, p.category, p.price, p.salePrice ?? '', p.stock, p.status, p.shortDescription, p.description, p.images[0]?.startsWith('http') ? p.images[0] : '', p.tags.join('|'),
    p.plant?.light ?? '', p.plant?.water ?? '', p.plant?.maintenance ?? '', p.plant ? (p.plant.petSafe ? 'yes' : 'no') : '', p.plant?.availability ?? '', p.plant?.trialDays ?? '', p.plant?.trialDeposit ?? '', p.plant?.botanicalName ?? '',
    p.accessory?.material ?? '', p.accessory?.nature ?? '', p.brand ?? '', p.accessory?.dimensions ?? '', p.accessory?.colour ?? '', p.seed?.germinationDays ?? '', p.seed?.sowingSeason ?? '', p.seed?.sunlight ?? '', p.seed?.seedsPerPacket ?? '', p.seed?.difficulty ?? ''].map(csvEsc).join(',')));
  return lines.join('\n');
}
export const CSV_TEMPLATE = CSV_COLUMNS.join(',') + '\n' +
  'Calathea Medallion,plant,indoor,649,,20,published,Round painted leaves for bright rooms.,Pet-safe calathea with deep green and purple leaves.,,indoor|pet-safe,bright-indirect,high,3,yes,both,7,199,Goeppertia roseopicta,,,,,,,,,,\n' +
  'Ceramic Pot Blush 6",accessory,pots-planters,499,449,40,published,Blush-pink glazed pot.,Hand-glazed ceramic pot with drainage hole.,,pots,,,,,,,,,Ceramic,neutral,ROOTED Studio,15 x 15 cm,Blush,,,,,\n' +
  'Bush Beans Seeds,seed,vegetables,69,,80,published,Easy beans for grow bags.,Compact bush beans that need no support.,,vegetables,,,,,,,,,,,,,,6-10,Feb-Mar and Sep-Oct,Full sun,30,Easy\n';

export interface ImportRow { row: number; product?: Product; errors: string[]; name: string }
export function validateCsv(text: string, knownCategories: string[]): ImportRow[] {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const missing = ['name', 'family', 'category', 'price', 'stock'].filter((c) => !header.includes(c));
  if (missing.length) return [{ row: 1, errors: [`Missing required column(s): ${missing.join(', ')}`], name: 'Header' }];
  return rows.slice(1).map((cells, i) => {
    const g = (k: string) => (cells[header.indexOf(k)] ?? '').trim();
    const errors: string[] = [];
    const name = g('name'); const family = g('family') as Family; const category = g('category');
    const price = Number(g('price')); const stock = Number(g('stock'));
    if (!name) errors.push('Name is empty');
    if (!['plant', 'accessory', 'seed'].includes(family)) errors.push(`Family must be plant, accessory or seed (got “${family || 'empty'}”)`);
    if (!category) errors.push('Category is empty'); else if (!knownCategories.includes(category)) errors.push(`Unknown category “${category}”. Add it in the product form first, or use an existing one.`);
    if (!(price > 0)) errors.push('Price must be a number above 0');
    if (!(stock >= 0) || g('stock') === '') errors.push('Stock must be 0 or more');
    const sale = g('sale_price') ? Number(g('sale_price')) : null;
    if (sale != null && !(sale > 0 && sale < price)) errors.push('Sale price must be below price');
    const img = g('image_url'); if (img && !/^https?:\/\//.test(img)) errors.push('Image URL must start with http(s)://');
    if (errors.length) return { row: i + 2, errors, name: name || `Row ${i + 2}` };
    const light = (g('light') || 'bright-indirect') as Light;
    const maint = Math.min(3, Math.max(1, Number(g('maintenance')) || 2)) as 1;
    const product = {
      id: '', sku: '', createdAt: '', rating: 0, reviewCount: 0,
      name, slug: slugify(name), family, category, subcategories: [category, ...g('tags').split('|').filter(Boolean)], price, salePrice: sale, stock,
      status: (g('status') === 'draft' ? 'draft' : 'published'), shortDescription: g('short_description') || name, description: g('description') || g('short_description') || name,
      tags: g('tags').split('|').filter(Boolean), images: img ? [img] : [], art: { type: family === 'seed' ? 'packet' : family === 'accessory' ? 'pot' : 'pothos' },
      brand: g('brand') || undefined, isNew: true, bestSeller: false, giftable: false, variants: [],
      plant: family === 'plant' ? { botanicalName: g('botanical_name'), light, water: (g('water') || 'medium') as 'medium', maintenance: maint, petSafe: /^(y|yes|true|1)$/i.test(g('pet_safe')), airPurifying: false, placement: light === 'bright-direct' ? 'outdoor' : 'indoor', availability: (['sale', 'trial', 'both'].includes(g('availability')) ? g('availability') : 'sale') as 'sale', trialDays: Number(g('trial_days')) || 7, trialDeposit: Number(g('trial_deposit')) || Math.round(price * 0.3), spaces: [], care: { light: '', water: '', soil: '', fertiliser: '', pruning: '', repotting: '' } } : undefined,
      accessory: family === 'accessory' ? { material: g('material'), dimensions: g('dimensions'), colour: g('colour'), nature: (['organic', 'chemical'].includes(g('nature')) ? g('nature') : 'neutral') as 'neutral', usage: '', safety: '', organicAlternative: '', kind: category } : undefined,
      seed: family === 'seed' ? { germinationDays: g('germination_days'), sowingSeason: g('sowing_season'), sunlight: g('sunlight'), suitability: 'both' as const, seedsPerPacket: Number(g('seeds_per_packet')) || 0, difficulty: (['Easy', 'Moderate', 'Hard'].includes(g('difficulty')) ? g('difficulty') : 'Easy') as 'Easy', growGuide: [] } : undefined,
    } as Product;
    return { row: i + 2, product, errors, name };
  });
}
