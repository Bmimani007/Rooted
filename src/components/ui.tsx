import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { artDataUrl, artBg } from '../lib/art';
import { effectivePrice, isChemical, isOrganic, isTrialEligible, productPath } from '../services/productService';
import { useStore } from '../context/Store';
import { useReveal } from '../hooks/useReveal';
import Icon from './Icon';

export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

export function Logo({ className = '', light = false }: { className?: string; light?: boolean }) {
  // Brand wordmark supplied by the ROOTED team (transparent PNG/WebP in public/brand). light = cream version for dark backgrounds.
  return <img src={`${import.meta.env.BASE_URL}brand/logo-${light ? 'cream' : 'green'}.webp`} alt="Rooted. A little closer to nature" className={`w-auto select-none ${className}`} width={479} height={180} draggable={false} />;
}

/** Product image: uploaded/remote photo if present (lazy, with fallback), otherwise the illustrated art. */
export function ProductImage({ product, className = '', index = 0, alt, bg = true, sizes = '(min-width: 1024px) 300px, 50vw', eager = false }: { product: Product; className?: string; index?: number; alt?: string; bg?: boolean; sizes?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const src = product.images[index];
  const altText = alt ?? altFor(product);
  if (src && !failed) {
    // Bundled photos have a 360px copy in photos/sm/ for cards and thumbnails; the browser picks by rendered size.
    const m = src.match(/^(.*photos\/)([^/]+\.webp)$/);
    const srcSet = m ? `${m[1]}sm/${m[2]} 360w, ${src} 720w` : undefined;
    return <img src={src} srcSet={srcSet} sizes={srcSet ? sizes : undefined} alt={altText} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} className={`object-cover ${className}`} width={720} height={720} />;
  }
  return (
    <div className={`relative ${className}`} style={{ background: bg ? artBg(product.id) : undefined }}>
      <img src={artDataUrl(product.art, product.id)} alt={altText} loading="lazy" className="absolute inset-0 w-full h-full object-contain p-[6%]" />
    </div>
  );
}
export function altFor(p: Product) {
  if (p.family === 'plant') return `${p.name}${p.plant?.light === 'low' ? ', a low light indoor plant' : p.plant?.placement === 'outdoor' ? ', balcony plant for India' : ', indoor plant'} in a pot`;
  if (p.family === 'seed') return `${p.name} packet, ${p.category === 'vegetables' ? 'vegetable seeds India' : 'seeds for Indian gardens'}`;
  if (p.family === 'bundle') return `${p.name}: plant kit with plants, pots and supplies`;
  return `${p.name}, ${p.category.replace(/-/g, ' ')} for home gardening`;
}

export function Stars({ value, size = 'w-4 h-4', label = true }: { value: number; size?: string; label?: boolean }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={value >= i - 0.25 ? 'text-terra' : 'text-cream-300'}><Icon name="star" className={size} /></span>)}
      {label && <span className="ml-1 text-sm text-charcoal-500">{value.toFixed(1)}</span>}
    </span>
  );
}

export function Price({ p, variantId, className = '' }: { p: Product; variantId?: string; className?: string }) {
  const v = p.variants.find((x) => x.id === variantId);
  const price = v ? v.price : effectivePrice(p);
  const compare = !v && p.salePrice ? p.price : p.bundle?.compareAt;
  return (
    <span className={`whitespace-nowrap ${className}`}>
      <span className="font-semibold text-charcoal">{inr(price)}</span>
      {compare && compare > price && <span className="ml-2 text-sm text-charcoal-500 line-through">{inr(compare)}</span>}
    </span>
  );
}

export function Badges({ p, max = 4 }: { p: Product; max?: number }) {
  const list: [string, string][] = [];
  if (isTrialEligible(p)) list.push(['Try at home', 'bg-forest text-cream']);
  if (p.plant?.petSafe) list.push(['Pet-safe', 'bg-sage-100 text-forest']);
  if (isOrganic(p)) list.push(['Organic', 'bg-sage-100 text-forest']);
  if (isChemical(p)) list.push(['Handle with care', 'bg-[#FFF1C9] text-[#6B4A00]']);
  if (p.stock > 0 && p.stock < 8) list.push(['Low stock', 'bg-terra-50 text-terra-600']);
  if (p.stock === 0) list.push(['Out of stock', 'bg-charcoal/10 text-charcoal']);
  if (p.isNew) list.push(['New', 'bg-white text-forest border border-forest/20']);
  if (p.salePrice) list.push(['Sale', 'bg-terra text-white']);
  return <div className="flex flex-wrap gap-1">{list.slice(0, max).map(([t, c]) => <span key={t} className={`badge ${c}`}>{t === 'Handle with care' && <Icon name="alert" className="w-3 h-3" />}{t}</span>)}</div>;
}

export function CareLeaves({ level }: { level: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Care effort ${level} of 3`} title={['', 'Easy care', 'Some care', 'Needs attention'][level]}>
      {[1, 2, 3].map((i) => <Icon key={i} name="leaf" className={`w-4 h-4 ${i <= level ? 'text-forest' : 'text-cream-300'}`} />)}
    </span>
  );
}

export const ProductCard = memo(function ProductCard({ p, compact = false }: { p: Product; compact?: boolean }) {
  const { addToCart, toggleWish, wishlist, setQuickView } = useStore();
  const wished = wishlist.includes(p.id);
  return (
    <article className="group card overflow-hidden flex flex-col h-full transition-shadow hover:shadow-lift">
      <div className="relative">
        <Link to={productPath(p)} className="block" aria-label={p.name}>
          <ProductImage product={p} className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        </Link>
        <div className="absolute left-2 top-2 right-12"><Badges p={p} max={compact ? 2 : 3} /></div>
        <button onClick={() => toggleWish(p.id)} className="absolute right-2 top-2 w-10 h-10 rounded-full bg-white/90 grid place-items-center shadow-soft" aria-pressed={wished} aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}>
          <Icon name="heart" className={`w-5 h-5 ${wished ? 'fill-terra text-terra' : 'text-forest'}`} />
        </button>
        {!compact && <button onClick={() => setQuickView(p.id)} className="hidden md:flex absolute bottom-2 left-1/2 -translate-x-1/2 btn-sm btn bg-white/95 text-forest shadow-soft opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"><Icon name="eye" className="w-4 h-4" />Quick view</button>}
      </div>
      <div className="p-3 sm:p-4 flex flex-col gap-1.5 flex-1">
        <Link to={productPath(p)} className="font-medium text-charcoal hover:text-forest leading-snug line-clamp-2">{p.name}</Link>
        {p.plant && <p className="text-xs text-charcoal-500 italic truncate">{p.plant.botanicalName}</p>}
        <div className="flex items-center gap-2 text-sm">{p.rating > 0 && <Stars value={p.rating} size="w-3.5 h-3.5" />}<span className="text-charcoal-500 text-xs">({p.reviewCount})</span></div>
        {p.plant && !compact && <div className="flex items-center gap-3 text-xs text-charcoal-500"><CareLeaves level={p.plant.maintenance} /><span>{{ low: 'Low light', 'bright-indirect': 'Bright indirect', 'bright-direct': 'Full sun' }[p.plant.light]}</span></div>}
        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <Price p={p} />
          <button onClick={() => addToCart(p.id)} disabled={p.stock === 0} className="btn-sm btn bg-forest text-cream hover:bg-forest-700" aria-label={`Add ${p.name} to cart`}><Icon name="plus" className="w-4 h-4" /><span className="hidden sm:inline">Add</span></button>
        </div>
      </div>
    </article>
  );
});

export function SkeletonGrid({ n = 8 }: { n?: number }) {
  return <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" aria-busy="true" aria-label="Loading products">{Array.from({ length: n }, (_, i) => <div key={i} className="card p-3"><div className="skeleton aspect-square" /><div className="skeleton h-4 mt-3 w-3/4" /><div className="skeleton h-4 mt-2 w-1/2" /></div>)}</div>;
}

export function Modal({ open, onClose, title, children, wide = false, labelledBy }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; wide?: boolean; labelledBy?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey); document.body.style.overflow = 'hidden';
    setTimeout(() => ref.current?.querySelector<HTMLElement>('button,input,select,textarea,a[href]')?.focus(), 30);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={labelledBy ? undefined : title} aria-labelledby={labelledBy}>
      <div className="absolute inset-0 bg-charcoal/50" onClick={onClose} />
      <div ref={ref} className={`relative bg-cream w-full ${wide ? 'sm:max-w-4xl' : 'sm:max-w-lg'} max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-lift animate-fadeup`}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-cream/95 backdrop-blur px-5 py-3 border-b border-cream-300">
          {title ? <h2 className="text-2xl">{title}</h2> : <span />}
          <button onClick={onClose} className="w-11 h-11 grid place-items-center rounded-full hover:bg-cream-200" aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Reveal({ children, className = '', as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' }) {
  const ref = useReveal<HTMLDivElement>();
  return <As ref={ref as never} className={`reveal ${className}`}>{children}</As>;
}

export function Breadcrumbs({ items }: { items: { name: string; path?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-charcoal-500 py-3">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <Icon name="chevron" className="w-3.5 h-3.5 opacity-60" />}
            {it.path && i < items.length - 1 ? <Link to={it.path} className="hover:text-forest underline-offset-2 hover:underline">{it.name}</Link> : <span aria-current="page" className="text-charcoal">{it.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Empty({ icon = 'leaf', title, text, action }: { icon?: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="text-center py-14 px-4 card">
      <div className="mx-auto w-16 h-16 rounded-full bg-sage-100 grid place-items-center text-forest"><Icon name={icon} className="w-8 h-8" /></div>
      <h3 className="mt-4 text-2xl">{title}</h3>
      {text && <p className="mt-1 text-charcoal-500 max-w-md mx-auto">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Accordion({ items }: { items: { q: string; a: ReactNode }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-cream-300 card">
      {items.map((it, i) => (
        <div key={i}>
          <h3 className="text-base font-sans font-medium">
            <button className="w-full flex items-center justify-between gap-4 text-left px-5 py-4 min-h-[44px] text-charcoal" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
              {it.q}<Icon name="down" className={`w-5 h-5 shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} />
            </button>
          </h3>
          {open === i && <div className="px-5 pb-5 text-charcoal/85">{it.a}</div>}
        </div>
      ))}
    </div>
  );
}

export function Tabs({ tabs, active, onChange, id = 'tabs' }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void; id?: string }) {
  return (
    <div role="tablist" aria-label="Sections" className="flex gap-1 overflow-x-auto border-b border-cream-300 -mx-1 px-1" onKeyDown={(e) => {
      const i = tabs.findIndex((t) => t.id === active);
      if (e.key === 'ArrowRight') onChange(tabs[(i + 1) % tabs.length].id);
      if (e.key === 'ArrowLeft') onChange(tabs[(i - 1 + tabs.length) % tabs.length].id);
    }}>
      {tabs.map((t) => (
        <button key={t.id} role="tab" id={`${id}-${t.id}`} aria-selected={active === t.id} tabIndex={active === t.id ? 0 : -1} onClick={() => onChange(t.id)}
          className={`px-4 min-h-[44px] whitespace-nowrap border-b-2 -mb-px text-sm font-medium ${active === t.id ? 'border-terra text-forest' : 'border-transparent text-charcoal-500 hover:text-forest'}`}>{t.label}</button>
      ))}
    </div>
  );
}

export function Qty({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-charcoal/20 bg-white" role="group" aria-label={label}>
      <button className="w-10 h-10 grid place-items-center" onClick={() => onChange(value - 1)} aria-label="Decrease quantity" disabled={value <= 1}><Icon name="minus" className="w-4 h-4" /></button>
      <span className="w-8 text-center" aria-live="polite">{value}</span>
      <button className="w-10 h-10 grid place-items-center" onClick={() => onChange(value + 1)} aria-label="Increase quantity"><Icon name="plus" className="w-4 h-4" /></button>
    </div>
  );
}

export function DemoNote({ children = 'Demo payment. No real charges.' }: { children?: ReactNode }) {
  return <p className="inline-flex items-center gap-1.5 text-xs text-charcoal-500 bg-cream-200 rounded-full px-3 py-1"><Icon name="info" className="w-3.5 h-3.5" />{children}</p>;
}

export function PageHeader({ title, intro, eyebrow, children }: { title: string; intro?: string; eyebrow?: string; children?: ReactNode }) {
  return (
    <div className="pt-4 pb-6 md:pt-8 md:pb-10">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1>{title}</h1>
      {intro && <p className="mt-3 text-lg text-charcoal/80 max-w-2xl">{intro}</p>}
      {children}
    </div>
  );
}

/** Reads a File into a compressed JPEG/WebP data URL (keeps localStorage small). */
export function fileToDataUrl(file: File, max = 1200, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file (JPG, PNG or WebP).'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        const webp = c.toDataURL('image/webp', quality);
        resolve(webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('That image could not be opened.'));
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/** Saves a file: uses the Claude artifact "downloads" capability when present, else a normal browser download. */
export async function saveFile(filename: string, data: Blob | string): Promise<boolean> {
  const blob = typeof data === 'string' ? new Blob([data], { type: filename.endsWith('.json') ? 'application/json' : filename.endsWith('.csv') ? 'text/csv' : 'text/plain' }) : data;
  try {
    const d = (await Promise.race([window.claude?.use?.('downloads'), new Promise((r) => setTimeout(() => r(null), 1500))])) as { save?: (o: { filename: string; data: Blob }) => Promise<unknown> } | null;
    if (d?.save) { await d.save({ filename, data: blob }); return true; }
  } catch { /* fall through */ }
  try {
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000); return true;
  } catch { return false; }
}
