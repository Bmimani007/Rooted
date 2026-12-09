import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProduct, effectivePrice, productPath } from '../services/productService';
import { artDataUrl } from '../lib/art';
import { track } from '../services/analytics';
import { useStore } from '../context/Store';
import Icon from './Icon';
import { inr, ProductImage } from './ui';

export interface CanvasItem { key: string; productId: string; x: number; y: number; scale: number; rot: number; variantId?: string }
const BASE_W = 0.22; // item width as a share of canvas width at scale 1

const itemSrc = (productId: string) => { const p = getProduct(productId); return p ? (p.images[0] && p.images[0].startsWith('data:') ? p.images[0] : artDataUrl(p.art, p.id)) : ''; };

/** Interactive composite: drag to move, select to resize/rotate/remove, hotspots with product tooltips. */
export default function DesignCanvas({ bg, items, onChange, editable = true, hotspots = false, aspect = 4 / 3, label }: {
  bg: string; items: CanvasItem[]; onChange?: (items: CanvasItem[]) => void; editable?: boolean; hotspots?: boolean; aspect?: number; label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [tip, setTip] = useState<string | null>(null);
  const drag = useRef<{ key: string; dx: number; dy: number } | null>(null);
  const { addToCart } = useStore();
  const upd = (key: string, patch: Partial<CanvasItem>) => onChange?.(items.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const onDown = (e: React.PointerEvent, it: CanvasItem) => {
    if (!editable) return; setSel(it.key); setTip(null);
    const r = box.current!.getBoundingClientRect();
    drag.current = { key: it.key, dx: (e.clientX - r.left) / r.width * 100 - it.x, dy: (e.clientY - r.top) / r.height * 100 - it.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return; const r = box.current!.getBoundingClientRect();
    upd(drag.current.key, { x: Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100 - drag.current.dx)), y: Math.max(5, Math.min(100, (e.clientY - r.top) / r.height * 100 - drag.current.dy)) });
  };
  const selected = items.find((i) => i.key === sel);
  const total = items.reduce((t, i) => { const p = getProduct(i.productId); return t + (p ? effectivePrice(p, i.variantId) : 0); }, 0);

  return (
    <div>
      <div ref={box} className="relative w-full overflow-hidden rounded-2xl bg-cream-200 select-none touch-none" style={{ aspectRatio: String(aspect) }} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onClick={(e) => { if (e.target === box.current || (e.target as HTMLElement).dataset.bg) { setSel(null); setTip(null); } }} role="group" aria-label={label}>
        <img src={bg} alt="" data-bg="1" className="absolute inset-0 w-full h-full object-cover pointer-events-auto" draggable={false} />
        {[...items].sort((a, b) => a.y - b.y).map((it) => {
          const p = getProduct(it.productId); if (!p) return null;
          return (
            <div key={it.key} className={`absolute ${editable ? 'cursor-grab active:cursor-grabbing' : ''}`} style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${BASE_W * 100 * it.scale}%`, transform: `translate(-50%, -100%) rotate(${it.rot}deg)`, transformOrigin: '50% 100%' }}>
              <img src={itemSrc(it.productId)} alt={p.name} draggable={false} onPointerDown={(e) => onDown(e, it)}
                tabIndex={editable ? 0 : -1} onKeyDown={(e) => { if (!editable) return; const d = e.shiftKey ? 5 : 1; const m: Record<string, Partial<CanvasItem>> = { ArrowLeft: { x: it.x - d }, ArrowRight: { x: it.x + d }, ArrowUp: { y: it.y - d }, ArrowDown: { y: it.y + d } }; if (m[e.key]) { e.preventDefault(); upd(it.key, m[e.key]); } if (e.key === 'Delete') onChange?.(items.filter((i) => i.key !== it.key)); setSel(it.key); }}
                className={`w-full drop-shadow-[0_6px_6px_rgba(0,0,0,0.25)] ${sel === it.key ? 'outline outline-2 outline-offset-2 outline-terra rounded' : ''}`} />
              {hotspots && (
                <button className="absolute left-1/2 top-[35%] -translate-x-1/2 w-6 h-6 grid place-items-center" aria-label={`${p.name}, ${inr(effectivePrice(p, it.variantId))}`}
                  onMouseEnter={() => setTip(it.key)} onFocus={() => setTip(it.key)} onClick={(e) => { e.stopPropagation(); setTip(tip === it.key ? null : it.key); track('hotspot_clicked', { product_id: p.id }); }}>
                  <span className="absolute inset-0 rounded-full bg-white/70 animate-pulsedot" /><span className="relative w-3.5 h-3.5 rounded-full bg-white border-[3px] border-terra shadow" />
                </button>
              )}
            </div>
          );
        })}
        {tip && (() => { const it = items.find((i) => i.key === tip); const p = it && getProduct(it.productId); if (!it || !p) return null; return (
          <div className="absolute z-20 w-56 card p-3 shadow-lift" style={{ left: `min(max(${it.x}%, 120px), calc(100% - 120px))`, top: `max(${it.y - 34 * it.scale}%, 8px)`, transform: 'translate(-50%, -100%)' }} onMouseLeave={() => setTip(null)}>
            <div className="flex gap-2"><ProductImage product={p} className="w-14 h-14 rounded-lg overflow-hidden shrink-0" /><div className="min-w-0"><Link to={productPath(p)} className="text-sm font-medium leading-tight hover:underline line-clamp-2">{p.name}</Link><p className="text-sm mt-0.5">{inr(effectivePrice(p, it.variantId))}</p></div></div>
            <button className="btn-primary btn-sm w-full mt-2" onClick={() => addToCart(p.id, { variantId: it.variantId })}>Add to cart</button>
          </div>); })()}
      </div>
      {editable && selected && (() => { const p = getProduct(selected.productId); return (
        <div className="mt-3 card p-3 flex flex-wrap items-center gap-4" aria-label="Edit selected item">
          <p className="text-sm font-medium min-w-[120px]">{p?.name}</p>
          <label className="text-sm flex items-center gap-2">Size<input type="range" min={0.3} max={3} step={0.05} value={selected.scale} onChange={(e) => upd(selected.key, { scale: Number(e.target.value) })} className="accent-forest w-28" /></label>
          <label className="text-sm flex items-center gap-2">Rotate<input type="range" min={-45} max={45} step={1} value={selected.rot} onChange={(e) => upd(selected.key, { rot: Number(e.target.value) })} className="accent-forest w-28" /></label>
          <button className="btn-ghost btn-sm" onClick={() => upd(selected.key, { rot: 0, scale: 1 })}><Icon name="refresh" className="w-4 h-4" />Reset</button>
          <button className="btn-ghost btn-sm text-terra-600" onClick={() => { onChange?.(items.filter((i) => i.key !== selected.key)); setSel(null); }}><Icon name="trash" className="w-4 h-4" />Remove</button>
        </div>); })()}
      {editable && <p className="mt-2 text-xs text-charcoal-500">Drag items to move them. Select one to resize, rotate or remove it. Keyboard: Tab to an item, then use the arrow keys.</p>}
      {hotspots && <p className="sr-only">Design total {inr(total)}</p>}
    </div>
  );
}

function loadImg(src: string): Promise<HTMLImageElement> { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
/** Flattens a design to a PNG blob (optionally with price tags) for download or saving. */
export async function renderComposite(bg: string, items: CanvasItem[], opts: { priceTags?: boolean; width?: number; aspect?: number; jpeg?: boolean } = {}): Promise<{ blob: Blob; dataUrl: string }> {
  const W = opts.width ?? 1200; const H = Math.round(W / (opts.aspect ?? 4 / 3));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d')!;
  const b = await loadImg(bg); const s = Math.max(W / b.width, H / b.height);
  ctx.drawImage(b, (W - b.width * s) / 2, (H - b.height * s) / 2, b.width * s, b.height * s);
  for (const it of [...items].sort((a, b2) => a.y - b2.y)) {
    const img = await loadImg(itemSrc(it.productId)); const w = W * BASE_W * it.scale; const h = (w * img.height) / img.width;
    ctx.save(); ctx.translate((it.x / 100) * W, (it.y / 100) * H); ctx.rotate((it.rot * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 6; ctx.drawImage(img, -w / 2, -h, w, h); ctx.restore();
    if (opts.priceTags) {
      const p = getProduct(it.productId); if (!p) continue; const label = `${p.name.length > 22 ? p.name.slice(0, 21) + '…' : p.name}  ${inr(effectivePrice(p, it.variantId))}`;
      ctx.font = '600 20px Inter, sans-serif'; const tw = ctx.measureText(label).width + 24; const tx = Math.min(W - tw - 8, Math.max(8, (it.x / 100) * W - tw / 2)); const ty = Math.max(8, (it.y / 100) * H - h * 0.55);
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.roundRect(tx, ty, tw, 34, 17); ctx.fill(); ctx.fillStyle = '#2F4A2A'; ctx.fillText(label, tx + 12, ty + 23);
    }
  }
  ctx.fillStyle = 'rgba(251,248,241,.9)'; ctx.fillRect(0, H - 34, W, 34); ctx.fillStyle = '#2F4A2A'; ctx.font = '16px Inter, sans-serif';
  ctx.fillText('ROOTED · Preview with real ROOTED product images. Real plants may look slightly different.', 14, H - 12);
  const type = opts.jpeg ? 'image/jpeg' : 'image/png';
  const dataUrl = c.toDataURL(type, 0.8);
  const blob: Blob = await new Promise((r) => c.toBlob((bb) => r(bb!), type, 0.8));
  return { blob, dataUrl };
}
