import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/Store';
import { CATEGORIES, FAMILY_META } from '../data/catalog';
import { getAllProducts, getProduct, effectivePrice, productPath, searchProducts, articles } from '../services/productService';
import { FREE_DELIVERY_MIN } from '../data/content';
import { track } from '../services/analytics';
import { read, write } from '../services/storage';
import Icon from './Icon';
import { Logo, ProductImage, inr, Modal, Badges, Price, Stars } from './ui';
import CareChat from './CareChat';

const NAV = [
  { to: '/shop', label: 'Shop', mega: true }, { to: '/shop/seeds', label: 'Seeds' }, { to: '/design-my-space', label: 'Design My Space' },
  { to: '/services', label: 'Services' }, { to: '/care', label: 'Plant Care' }, { to: '/shop/bundles', label: 'Bundles' },
  { to: '/community', label: 'Community' }, { to: '/blog', label: 'Blog' },
];

function SearchBox({ onDone, autoFocus = false }: { onDone?: () => void; autoFocus?: boolean }) {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [idx, setIdx] = useState(-1);
  const nav = useNavigate();
  const results = useMemo(() => {
    if (q.trim().length < 2) return [];
    const prods = searchProducts(q).slice(0, 6).map((p) => ({ type: 'Product', label: p.name, to: productPath(p), sub: inr(effectivePrice(p)) }));
    const arts = articles.all().filter((a) => (a.title + a.excerpt + a.category).toLowerCase().includes(q.toLowerCase())).slice(0, 3).map((a) => ({ type: 'Article', label: a.title, to: `/blog/${a.slug}`, sub: a.category }));
    return [...prods, ...arts];
  }, [q]);
  const go = (to: string) => { setOpen(false); setQ(''); onDone?.(); nav(to); };
  return (
    <form role="search" className="relative w-full" onSubmit={(e) => { e.preventDefault(); if (idx >= 0 && results[idx]) go(results[idx].to); else if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`); }}>
      <label htmlFor="site-search" className="sr-only">Search plants, seeds, accessories and articles</label>
      <Icon name="search" className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-500" />
      <input id="site-search" autoFocus={autoFocus} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setIdx(-1); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(results.length - 1, i + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(-1, i - 1)); } }}
        role="combobox" aria-expanded={open && results.length > 0} aria-controls="search-list" aria-autocomplete="list" aria-activedescendant={idx >= 0 ? `sr-${idx}` : undefined}
        placeholder="Search snake plant, cocopeat, tomato seeds…" className="input pl-10 rounded-full bg-cream-200/70 border-transparent focus:bg-white" />
      {open && results.length > 0 && (
        <ul id="search-list" role="listbox" className="absolute z-50 mt-2 w-full card p-1 max-h-[60vh] overflow-auto">
          {results.map((r, i) => (
            <li key={r.to} id={`sr-${i}`} role="option" aria-selected={i === idx}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(r.to)} className={`w-full text-left px-3 py-2 rounded-lg flex justify-between gap-3 ${i === idx ? 'bg-sage-100' : 'hover:bg-cream-200'}`}>
                <span><span className="block text-sm">{r.label}</span><span className="text-xs text-charcoal-500">{r.type}</span></span><span className="text-sm text-charcoal-500 whitespace-nowrap">{r.sub}</span>
              </button>
            </li>
          ))}
          <li><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(`/search?q=${encodeURIComponent(q)}`)} className="w-full text-left px-3 py-2 text-sm text-forest font-medium">See all results for “{q}”</button></li>
        </ul>
      )}
    </form>
  );
}

function MegaMenu({ onClose }: { onClose: () => void }) {
  const col = (fam: 'plant' | 'accessory' | 'seed') => CATEGORIES.filter((c) => c.family === fam);
  return (
    <div className="absolute left-0 right-0 top-full bg-cream border-t border-cream-300 shadow-lift z-40" onMouseLeave={onClose}>
      <div className="container-r grid grid-cols-4 gap-8 py-8">
        <div>
          <p className="font-serif text-xl text-forest mb-2">Plants</p>
          <div className="flex gap-2 mb-3"><Link onClick={onClose} to="/shop/plants?mode=sale" className="badge bg-forest text-cream">For sale</Link><Link onClick={onClose} to="/shop/plants?mode=trial" className="badge bg-terra text-white">Try at home</Link></div>
          <ul className="grid grid-cols-1 gap-1 text-sm">{col('plant').map((c) => <li key={c.slug}><Link onClick={onClose} className="hover:text-forest hover:underline" to={`/shop/plants/${c.slug}`}>{c.label}</Link></li>)}</ul>
        </div>
        <div>
          <p className="font-serif text-xl text-forest mb-2">Accessories</p>
          <ul className="grid gap-1 text-sm">{col('accessory').map((c) => <li key={c.slug}><Link onClick={onClose} className="hover:text-forest hover:underline" to={`/shop/accessories/${c.slug}`}>{c.label}</Link></li>)}</ul>
        </div>
        <div>
          <p className="font-serif text-xl text-forest mb-2">Seeds</p>
          <ul className="grid gap-1 text-sm mb-6">{col('seed').map((c) => <li key={c.slug}><Link onClick={onClose} className="hover:text-forest hover:underline" to={`/shop/seeds/${c.slug}`}>{c.label}</Link></li>)}<li><Link onClick={onClose} className="hover:underline" to="/shop/bundles/seed-starter-kit">Seed Starter Kit</Link></li></ul>
          <p className="font-serif text-xl text-forest mb-2">More</p>
          <ul className="grid gap-1 text-sm"><li><Link onClick={onClose} to="/shop/bundles" className="hover:underline">Bundles and kits</Link></li><li><Link onClick={onClose} to="/shop/gifts" className="hover:underline">Gifts</Link></li><li><Link onClick={onClose} to="/trial" className="hover:underline">How trials work</Link></li></ul>
        </div>
        <Link onClick={onClose} to="/design-my-space" className="rounded-2xl bg-forest text-cream p-6 flex flex-col justify-between hover:bg-forest-700">
          <div><p className="text-sage text-sm">Find My Plant</p><p className="font-serif text-2xl mt-1">Not sure what to buy?</p><p className="text-sm mt-2 text-cream/80">Upload a photo, set a budget and see your space designed with plants.</p></div>
          <span className="mt-6 inline-flex items-center gap-2 font-medium">Design my space <Icon name="arrow" /></span>
        </Link>
      </div>
    </div>
  );
}

function Header() {
  const { cartCount, wishlist, user, setMiniCart } = useStore();
  const [mega, setMega] = useState(false); const [drawer, setDrawer] = useState(false); const [mSearch, setMSearch] = useState(false);
  const loc = useLocation();
  useEffect(() => { setMega(false); setDrawer(false); setMSearch(false); }, [loc.pathname]);
  return (
    <header className="sticky top-0 z-50 bg-cream/95 backdrop-blur border-b border-cream-300">
      <div className="bg-forest text-cream text-xs sm:text-sm">
        <p className="container-r py-2 text-center">Free delivery on orders above ₹999 · Healthy-plant guarantee · <Link to="/trial" className="underline underline-offset-2">Try plants at home</Link></p>
      </div>
      <div className="container-r flex items-center gap-3 h-16 md:h-[72px]">
        <button className="lg:hidden w-11 h-11 grid place-items-center -ml-2" onClick={() => setDrawer(true)} aria-label="Open menu"><Icon name="menu" /></button>
        <Link to="/" aria-label="ROOTED home" className="shrink-0"><Logo className="h-11 md:h-12 w-auto" /></Link>
        <nav aria-label="Main" className="hidden lg:flex items-center gap-0.5 ml-4 text-[15px]">
          {NAV.map((n) => n.mega ? (
            <button key={n.to} onMouseEnter={() => setMega(true)} onClick={() => setMega((m) => !m)} aria-expanded={mega} className="px-2.5 min-h-[44px] inline-flex items-center gap-1 hover:text-forest">{n.label}<Icon name="down" className="w-4 h-4" /></button>
          ) : (
            <NavLink key={n.to} to={n.to} end={n.to === '/shop/seeds'} onMouseEnter={() => setMega(false)} className={({ isActive }) => `px-2.5 min-h-[44px] inline-flex items-center hover:text-forest ${isActive ? 'text-forest font-medium underline decoration-terra decoration-2 underline-offset-8' : ''}`}>{n.label}</NavLink>
          ))}
        </nav>
        <div className="hidden md:block flex-1 max-w-sm ml-auto"><SearchBox /></div>
        <div className="flex items-center ml-auto md:ml-2">
          <button className="md:hidden w-11 h-11 grid place-items-center" onClick={() => setMSearch((s) => !s)} aria-label="Search"><Icon name="search" /></button>
          <Link to="/account/wishlist" className="relative w-11 h-11 grid place-items-center" aria-label={`Wishlist, ${wishlist.length} items`}><Icon name="heart" />{wishlist.length > 0 && <span className="absolute top-1 right-1 min-w-[18px] h-[18px] rounded-full bg-terra text-white text-[10px] grid place-items-center px-1">{wishlist.length}</span>}</Link>
          <button onClick={() => setMiniCart(true)} className="relative w-11 h-11 grid place-items-center" aria-label={`Cart, ${cartCount} items`}><Icon name="cart" />{cartCount > 0 && <span className="absolute top-1 right-0.5 min-w-[18px] h-[18px] rounded-full bg-terra text-white text-[10px] grid place-items-center px-1">{cartCount}</span>}</button>
          <Link to={user?.isAdmin ? '/admin' : '/account'} className="hidden sm:grid w-11 h-11 place-items-center" aria-label={user ? `Account: ${user.name}` : 'Sign in'}><Icon name="user" /></Link>
        </div>
      </div>
      {mSearch && <div className="md:hidden container-r pb-3"><SearchBox autoFocus onDone={() => setMSearch(false)} /></div>}
      {mega && <div className="hidden lg:block"><MegaMenu onClose={() => setMega(false)} /></div>}
      {drawer && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-charcoal/50" onClick={() => setDrawer(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-[86%] max-w-sm bg-cream overflow-y-auto p-5 animate-fadeup">
            <div className="flex items-center justify-between"><Logo className="h-10" /><button className="w-11 h-11 grid place-items-center" onClick={() => setDrawer(false)} aria-label="Close menu"><Icon name="close" /></button></div>
            <nav aria-label="Mobile" className="mt-6 grid gap-1">
              {[{ to: '/shop/plants', label: 'Shop Plants' }, { to: '/shop/accessories', label: 'Accessories' }, ...NAV.filter((n) => !n.mega), { to: '/design-my-space', label: 'Find My Plant' }, { to: '/shop/gifts', label: 'Gifts' }, { to: '/trial', label: 'Try at home' }, { to: '/account', label: user ? 'My account' : 'Sign in' }].map((n) => (
                <Link key={n.label} to={n.to} className="px-3 py-3 rounded-xl hover:bg-cream-200 text-lg font-serif text-forest">{n.label}</Link>
              ))}
            </nav>
            <details className="mt-4"><summary className="px-3 py-2 cursor-pointer text-sm font-medium">All plant categories</summary><div className="grid grid-cols-2 gap-1 mt-2">{CATEGORIES.filter((c) => c.family === 'plant').map((c) => <Link key={c.slug} to={`/shop/plants/${c.slug}`} className="text-sm px-3 py-2 rounded-lg bg-white">{c.label}</Link>)}</div></details>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const [email, setEmail] = useState(''); const [done, setDone] = useState(false);
  return (
    <footer className="bg-forest text-cream mt-16 pb-24 lg:pb-0">
      <div className="container-r py-12 grid gap-10 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo light className="h-14" />
          <p className="mt-4 text-cream/80 max-w-sm">Plants, garden supplies and honest care help for urban India. Help when you ask, never constant notifications.</p>
          <form className="mt-6 max-w-sm" onSubmit={(e) => { e.preventDefault(); if (/^\S+@\S+\.\S+$/.test(email)) setDone(true); }}>
            <label htmlFor="nl" className="text-sm font-medium">Newsletter: one calm email a month</label>
            {done ? <p className="mt-2 text-sage" role="status">Thank you. You are on the list.</p> : (
              <div className="mt-2 flex gap-2"><input id="nl" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" className="input bg-white/95" /><button className="btn-primary">Join</button></div>
            )}
          </form>
          <div className="mt-6 flex gap-2">
            {[['instagram', 'Instagram', 'https://instagram.com'], ['youtube', 'YouTube', 'https://youtube.com'], ['pinterest', 'Pinterest', 'https://pinterest.com'], ['whatsapp', 'WhatsApp', 'https://wa.me/919000000000']].map(([i, l, u]) => (
              <a key={i} href={u} target="_blank" rel="noopener noreferrer" aria-label={`ROOTED on ${l}`} className="w-11 h-11 rounded-full bg-white/10 grid place-items-center hover:bg-white/20"><Icon name={i} /></a>
            ))}
          </div>
        </div>
        <div>
          <p className="font-serif text-xl mb-3">Shop</p>
          <ul className="space-y-2 text-cream/80 text-sm">{[['Plants', '/shop/plants'], ['Accessories', '/shop/accessories'], ['Seeds', '/shop/seeds'], ['Bundles and kits', '/shop/bundles'], ['Gifts', '/shop/gifts'], ['Design My Space', '/design-my-space'], ['Book a Gardener', '/services/book-a-gardener']].map(([l, t]) => <li key={t}><Link className="hover:text-white hover:underline" to={t}>{l}</Link></li>)}</ul>
        </div>
        <div>
          <p className="font-serif text-xl mb-3">Help</p>
          <ul className="space-y-2 text-cream/80 text-sm">{[['FAQs', '/faq'], ['Contact us', '/contact'], ['Shipping and delivery', '/policies/shipping'], ['Returns and replacements', '/policies/returns'], ['Trial policy', '/policies/trial'], ['Plant Care Assistant', '/care']].map(([l, t]) => <li key={t}><Link className="hover:text-white hover:underline" to={t}>{l}</Link></li>)}</ul>
        </div>
        <div>
          <p className="font-serif text-xl mb-3">ROOTED</p>
          <ul className="space-y-2 text-cream/80 text-sm">{[['About us', '/about'], ['Community', '/community'], ['Blog', '/blog'], ['Privacy policy', '/policies/privacy'], ['Photo credits', '/credits'], ['Terms of use', '/policies/terms'], ['Admin', '/admin']].map(([l, t]) => <li key={t}><Link className="hover:text-white hover:underline" to={t}>{l}</Link></li>)}</ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-r py-5 flex flex-col md:flex-row gap-4 items-center justify-between text-xs text-cream/70">
          <p>© 2026 ROOTED. A university e-commerce demo. All prices, ratings and stock are sample data.</p>
          <ul className="flex flex-wrap gap-2" aria-label="Payment methods">{['UPI', 'Visa', 'Mastercard', 'RuPay', 'Net banking', 'Cash on delivery'].map((m) => <li key={m} className="rounded-md bg-white/10 px-2.5 py-1 text-cream">{m}</li>)}</ul>
        </div>
      </div>
    </footer>
  );
}

function MobileTabBar() {
  const { cartCount, setMiniCart } = useStore();
  const items = [{ to: '/', icon: 'home', label: 'Home' }, { to: '/shop', icon: 'shop', label: 'Shop' }, { to: '/design-my-space', icon: 'design', label: 'Design' }, { to: '/care', icon: 'care', label: 'Care' }];
  return (
    <nav aria-label="Quick" className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-cream/95 backdrop-blur border-t border-cream-300 pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-5">
        {items.map((i) => <li key={i.to}><NavLink end={i.to === '/'} to={i.to} className={({ isActive }) => `flex flex-col items-center justify-center h-14 text-[11px] ${isActive ? 'text-forest font-semibold' : 'text-charcoal-500'}`}><Icon name={i.icon} className="w-5 h-5" />{i.label}</NavLink></li>)}
        <li><button onClick={() => setMiniCart(true)} className="relative w-full flex flex-col items-center justify-center h-14 text-[11px] text-charcoal-500"><Icon name="cart" className="w-5 h-5" />Cart{cartCount > 0 && <span className="absolute top-1.5 left-1/2 ml-2 min-w-[16px] h-4 rounded-full bg-terra text-white text-[10px] grid place-items-center px-1">{cartCount}</span>}</button></li>
      </ul>
    </nav>
  );
}

export function FreeDeliveryBar({ subtotal }: { subtotal: number }) {
  const left = FREE_DELIVERY_MIN - subtotal; const pct = Math.min(100, (subtotal / FREE_DELIVERY_MIN) * 100);
  return (
    <div>
      <p className="text-sm">{left > 0 ? <>Add <b>{inr(left)}</b> more for free delivery.</> : <>You have unlocked <b>free delivery</b>.</>}</p>
      <div className="h-2 rounded-full bg-cream-300 mt-2 overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to free delivery"><div className="h-full bg-forest transition-all" style={{ width: pct + '%' }} /></div>
    </div>
  );
}

function MiniCart() {
  const { miniCart, setMiniCart, cart, subtotal, setQty, removeLine } = useStore();
  const { pathname } = useLocation();
  useEffect(() => { setMiniCart(false); }, [pathname]);
  const nav = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (miniCart) setTimeout(() => ref.current?.querySelector<HTMLElement>('button')?.focus(), 30); const k = (e: KeyboardEvent) => e.key === 'Escape' && setMiniCart(false); document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [miniCart]);
  if (!miniCart) return null;
  return (
    <div className="fixed inset-0 z-[65]" role="dialog" aria-modal="true" aria-label="Your cart">
      <div className="absolute inset-0 bg-charcoal/40" onClick={() => setMiniCart(false)} />
      <div ref={ref} className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-cream shadow-lift flex flex-col animate-fadeup">
        <div className="flex items-center justify-between px-5 h-16 border-b border-cream-300"><h2 className="text-2xl">Your cart</h2><button onClick={() => setMiniCart(false)} className="w-11 h-11 grid place-items-center" aria-label="Close cart"><Icon name="close" /></button></div>
        {cart.length === 0 ? (
          <div className="p-8 text-center flex-1 grid place-content-center"><p className="font-serif text-2xl text-forest">Your cart is empty</p><p className="text-charcoal-500 mt-1">Let’s find something green.</p><button className="btn-primary mt-5" onClick={() => { setMiniCart(false); nav('/shop/plants'); }}>Shop plants</button></div>
        ) : (
          <>
            <div className="px-5 py-4 border-b border-cream-300"><FreeDeliveryBar subtotal={subtotal} /></div>
            <ul className="flex-1 overflow-y-auto divide-y divide-cream-300 px-5">
              {cart.map((l) => { const p = getProduct(l.productId); if (!p) return null; const v = p.variants.find((x) => x.id === l.variantId);
                const unit = l.mode === 'trial' ? p.plant?.trialDeposit ?? 0 : effectivePrice(p, l.variantId);
                return (
                  <li key={l.key} className="py-4 flex gap-3">
                    <ProductImage product={p} className="w-20 h-20 rounded-xl overflow-hidden shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2"><Link to={productPath(p)} onClick={() => setMiniCart(false)} className="font-medium leading-snug hover:underline">{p.name}</Link><span className="font-medium whitespace-nowrap">{inr(unit * l.qty)}</span></div>
                      <p className="text-xs text-charcoal-500">{v?.label}{l.mode === 'trial' && <span className="badge bg-forest text-cream ml-1">Trial</span>}</p>
                      {l.mode === 'trial' && <p className="text-xs text-charcoal-500 mt-0.5">Refundable deposit now. Pay {inr(effectivePrice(p, l.variantId) - unit)} only if you keep it.</p>}
                      <div className="mt-2 flex items-center justify-between">{l.mode === 'trial' ? <span className="text-xs">Qty 1</span> : <div className="scale-90 origin-left"><QtyMini value={l.qty} onChange={(n) => setQty(l.key, n)} /></div>}<button className="text-sm text-charcoal-500 hover:text-terra underline" onClick={() => removeLine(l.key)}>Remove</button></div>
                    </div>
                  </li>
                ); })}
            </ul>
            <div className="p-5 border-t border-cream-300 bg-white/60">
              <div className="flex justify-between text-lg"><span>Subtotal</span><span className="font-semibold">{inr(subtotal)}</span></div>
              <p className="text-xs text-charcoal-500 mt-1">Delivery and coupons are calculated at checkout.</p>
              <div className="grid grid-cols-2 gap-2 mt-4"><button className="btn-outline" onClick={() => { setMiniCart(false); nav('/cart'); }}>View cart</button><button className="btn-primary" onClick={() => { setMiniCart(false); nav('/checkout'); }}>Checkout</button></div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
function QtyMini({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return <div className="inline-flex items-center rounded-lg border border-charcoal/20 bg-white"><button className="w-9 h-9 grid place-items-center" onClick={() => onChange(value - 1)} aria-label="Decrease quantity"><Icon name="minus" className="w-4 h-4" /></button><span className="w-6 text-center text-sm">{value}</span><button className="w-9 h-9 grid place-items-center" onClick={() => onChange(value + 1)} aria-label="Increase quantity"><Icon name="plus" className="w-4 h-4" /></button></div>;
}

function CookieBanner() {
  const [shown, setShown] = useState(() => read<string | null>('consent', null) === null);
  if (!shown) return null;
  const set = (v: string) => { write('consent', v); setShown(false); };
  return (
    <div className="fixed bottom-16 lg:bottom-4 left-4 right-4 md:right-auto md:max-w-md z-[55] card p-4 shadow-lift" role="region" aria-label="Cookie consent">
      <p className="text-sm"><b className="font-medium">We use a few cookies.</b> Essential ones keep your cart working. With your OK, analytics help us improve ROOTED. <Link to="/policies/privacy" className="underline">Privacy policy</Link></p>
      <div className="mt-3 flex gap-2"><button className="btn-forest btn-sm" onClick={() => set('all')}>Accept all</button><button className="btn-outline btn-sm" onClick={() => set('essential')}>Essential only</button></div>
    </div>
  );
}

function CareWidget() {
  const { careOpen, setCareOpen } = useStore();
  const loc = useLocation();
  if (loc.pathname.startsWith('/admin')) return null;
  return (
    <>
      {!careOpen && loc.pathname !== '/care' && (
        <button onClick={() => setCareOpen(true)} className="fixed right-4 bottom-20 lg:bottom-6 z-40 btn-forest shadow-lift rounded-full pl-4 pr-5" aria-label="Ask Plant Care Assistant">
          <Icon name="chat" /><span className="hidden sm:inline">Ask Plant Care Assistant</span>
        </button>
      )}
      {careOpen && (
        <div className="fixed z-[66] inset-0 sm:inset-auto sm:right-4 sm:bottom-4 sm:w-[400px] sm:h-[600px] sm:max-h-[85vh] bg-cream sm:rounded-2xl shadow-lift border border-cream-300 flex flex-col" role="dialog" aria-label="Plant Care Assistant">
          <div className="flex items-center justify-between px-4 h-14 bg-forest text-cream sm:rounded-t-2xl">
            <p className="font-serif text-xl">Plant Care Assistant</p>
            <div className="flex"><Link to="/care" onClick={() => setCareOpen(false)} className="text-sm underline px-2 py-3">Open full page</Link><button onClick={() => setCareOpen(false)} className="w-11 h-11 grid place-items-center" aria-label="Close assistant"><Icon name="close" /></button></div>
          </div>
          <CareChat compact />
        </div>
      )}
    </>
  );
}

function QuickView() {
  const { quickView, setQuickView, addToCart } = useStore();
  const p = quickView ? getProduct(quickView) : null;
  return (
    <Modal open={!!p} onClose={() => setQuickView(null)} title="Quick view" wide>
      {p && (
        <div className="grid sm:grid-cols-2 gap-6">
          <ProductImage product={p} className="aspect-square rounded-2xl overflow-hidden" />
          <div>
            <Badges p={p} />
            <h3 className="text-3xl mt-2">{p.name}</h3>
            <div className="mt-1"><Stars value={p.rating} /></div>
            <p className="mt-3 text-xl"><Price p={p} /></p>
            <p className="mt-3 text-charcoal/80">{p.shortDescription}</p>
            <div className="mt-5 flex flex-wrap gap-2"><button className="btn-primary" onClick={() => { addToCart(p.id); setQuickView(null); }}>Add to cart</button><Link className="btn-outline" to={productPath(p)} onClick={() => setQuickView(null)}>Full details</Link></div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Toasts() {
  const { toasts } = useStore();
  return <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm" aria-live="polite">{toasts.map((t) => <div key={t.id} className="bg-charcoal text-cream rounded-xl px-4 py-3 shadow-lift flex items-center justify-between gap-3 animate-fadeup text-sm"><span>{t.text}</span>{t.action && <Link className="underline font-medium" to={t.action.to}>{t.action.label}</Link>}</div>)}</div>;
}

export default function Layout({ children }: { children: ReactNode }) {
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); track('page_view', { path: loc.pathname }); }, [loc.pathname]);
  const admin = loc.pathname.startsWith('/admin');
  return (
    <div className="min-h-screen flex flex-col">
      <button onClick={() => document.getElementById('main')?.focus()} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] btn-forest">Skip to content</button>
      {!admin && <Header />}
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>
      {!admin && <Footer />}
      {!admin && <MobileTabBar />}
      <MiniCart /><CareWidget /><QuickView /><Toasts /><CookieBanner />
    </div>
  );
}
