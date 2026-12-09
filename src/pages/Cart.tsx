import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/Store';
import { getProduct, effectivePrice, productPath, validateCoupon, isChemical } from '../services/productService';
import { checkPincode, DELIVERY_FEE, FREE_DELIVERY_MIN } from '../data/content';
import { useSeo } from '../hooks/useSeo';
import { track } from '../services/analytics';
import { Empty, PageHeader, ProductImage, Qty, inr, ProductCard } from '../components/ui';
import { FreeDeliveryBar } from '../components/Layout';
import { getAllProducts } from '../services/productService';

export function useTotals() {
  const { cart, subtotal, coupon } = useStore();
  const buySubtotal = cart.filter((l) => l.mode === 'buy').reduce((t, l) => { const p = getProduct(l.productId); return p ? t + effectivePrice(p, l.variantId) * l.qty : t; }, 0);
  const c = coupon ? validateCoupon(coupon, buySubtotal) : null;
  const discount = c?.ok ? c.discount : 0;
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE;
  const hasChem = cart.some((l) => { const p = getProduct(l.productId); return p && isChemical(p); });
  return { subtotal, discount, delivery, total: Math.max(0, subtotal - discount + delivery), coupon: c, hasChem };
}

export default function Cart() {
  useSeo({ title: 'Your cart', description: 'Review the plants and supplies in your cart.', noindex: true });
  const { cart, setQty, removeLine, coupon, setCoupon } = useStore();
  const t = useTotals(); const nav = useNavigate();
  const [code, setCode] = useState(coupon); const [msg, setMsg] = useState(''); const [pin, setPin] = useState(''); const [pinMsg, setPinMsg] = useState('');
  const [ack, setAck] = useState(false);
  const recs = getAllProducts().filter((p) => p.bestSeller && !cart.some((l) => l.productId === p.id)).slice(0, 4);
  if (!cart.length) return <div className="container-r py-10"><Empty icon="cart" title="Your cart is empty" text="Not sure where to start? Let the Space Designer suggest plants that suit your room and budget." action={<div className="flex flex-wrap gap-2 justify-center"><Link to="/shop/plants" className="btn-forest">Shop plants</Link><Link to="/design-my-space" className="btn-outline">Design my space</Link></div>} /><div className="mt-10"><h2>Popular right now</h2><div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-4">{recs.map((p) => <ProductCard key={p.id} p={p} compact />)}</div></div></div>;
  return (
    <div className="container-r">
      <PageHeader title="Your cart" />
      <div className="grid lg:grid-cols-[1fr_380px] gap-8">
        <section aria-label="Items">
          <div className="card divide-y divide-cream-300">
            {cart.map((l) => { const p = getProduct(l.productId); if (!p) return null; const v = p.variants.find((x) => x.id === l.variantId);
              const unit = l.mode === 'trial' ? p.plant?.trialDeposit ?? 0 : effectivePrice(p, l.variantId);
              return (
                <div key={l.key} className="p-4 flex gap-4">
                  <ProductImage product={p} className="w-24 h-24 rounded-xl overflow-hidden shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap justify-between gap-2"><Link to={productPath(p)} className="font-medium hover:underline">{p.name}</Link><span className="font-semibold">{inr(unit * l.qty)}</span></div>
                    <p className="text-sm text-charcoal-500">{v?.label}{p.family === 'seed' && ' · Seeds'}{p.family === 'accessory' && ' · Accessory'}</p>
                    {l.mode === 'trial' && <p className="mt-1 text-sm"><span className="badge bg-forest text-cream mr-1">Trial</span>Refundable deposit. {p.plant?.trialDays}-day trial; pay {inr(effectivePrice(p, l.variantId) - unit)} only if you keep it.</p>}
                    {isChemical(p) && <p className="mt-1 text-sm"><span className="badge bg-[#FFF1C9] text-[#6B4A00]">Handle with care</span></p>}
                    <div className="mt-3 flex items-center gap-4">{l.mode === 'trial' ? <span className="text-sm">Qty 1</span> : <Qty value={l.qty} onChange={(n) => setQty(l.key, n)} label={`Quantity of ${p.name}`} />}<button className="text-sm underline text-charcoal-500 hover:text-terra-600" onClick={() => removeLine(l.key)}>Remove</button></div>
                  </div>
                </div>); })}
          </div>
          <p className="mt-3 text-sm text-charcoal-500">Plants ship in protective packaging, upright and watered.</p>
        </section>
        <aside className="card p-5 h-fit lg:sticky lg:top-28" aria-label="Order summary">
          <h2 className="text-2xl">Summary</h2>
          <div className="mt-4"><FreeDeliveryBar subtotal={t.subtotal} /></div>
          <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = validateCoupon(code, t.subtotal); setMsg(r.message); if (r.ok) setCoupon(r.code!); }}>
            <label className="sr-only" htmlFor="coupon">Coupon code</label><input id="coupon" className="input uppercase" placeholder="Coupon (try ROOTED10)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /><button className="btn-outline">Apply</button>
          </form>
          {(msg || t.coupon) && <p className={`text-sm mt-1 ${t.coupon?.ok ? 'text-forest' : 'text-terra-600'}`} role="status">{msg || t.coupon?.message} {t.coupon?.ok && <button className="underline ml-1" onClick={() => { setCoupon(''); setCode(''); setMsg(''); }}>Remove</button>}</p>}
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = checkPincode(pin); setPinMsg(r.valid ? `Delivers to ${r.city || 'your area'} in about ${r.days} days.` : 'Enter a valid 6-digit pincode.'); }}>
            <label className="sr-only" htmlFor="cpin">Pincode</label><input id="cpin" className="input" inputMode="numeric" maxLength={6} placeholder="Pincode" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} /><button className="btn-outline">Check</button>
          </form>
          {pinMsg && <p className="text-sm mt-1" role="status">{pinMsg}</p>}
          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(t.subtotal)}</dd></div>
            {t.discount > 0 && <div className="flex justify-between text-forest"><dt>Discount ({t.coupon?.code})</dt><dd>−{inr(t.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{t.delivery ? inr(t.delivery) : 'Free'}</dd></div>
            <div className="flex justify-between text-lg font-semibold pt-2 border-t border-cream-300"><dt>Total</dt><dd>{inr(t.total)}</dd></div>
          </dl>
          {t.hasChem && <label className="mt-4 flex gap-2 text-sm bg-[#FFF8E1] rounded-xl p-3"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1" />I understand some items are chemicals. I will read the safety panel, use them as directed and store them away from children and pets.</label>}
          <button className="btn-primary w-full mt-5" disabled={t.hasChem && !ack} onClick={() => { track('checkout_started', { value: t.total }); nav('/checkout', { state: { ack } }); }}>Checkout</button>
          <Link to="/shop" className="btn-ghost w-full mt-2">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
