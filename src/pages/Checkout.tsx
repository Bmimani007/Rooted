import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { Address, Order } from '../types';
import { useStore } from '../context/Store';
import { useTotals } from './Cart';
import { getProduct, effectivePrice, orders, trials, collectionPlants, saveProduct } from '../services/productService';
import { checkPincode } from '../data/content';
import { useSeo } from '../hooks/useSeo';
import { track } from '../services/analytics';
import { read, write, uid } from '../services/storage';
import { DemoNote, Empty, ProductImage, inr } from '../components/ui';
import Icon from '../components/Icon';

const STEPS = ['Address', 'Delivery', 'Payment', 'Review'];
const DELIVERY = [
  { id: 'standard', label: 'Standard (2–4 days)', fee: 0 },
  { id: 'express', label: 'Express (next day, Hyderabad only)', fee: 99 },
];

export default function Checkout() {
  useSeo({ title: 'Checkout', description: 'Secure checkout', noindex: true });
  const { cart, user, clearCart } = useStore();
  const t = useTotals(); const nav = useNavigate(); const loc = useLocation();
  const [step, setStep] = useState(0);
  const [addr, setAddr] = useState<Address & { email: string }>(() => read('lastAddress', { name: user?.name ?? '', phone: '', line1: '', city: '', pincode: '', email: user?.email ?? '' }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [delivery, setDelivery] = useState('standard');
  const [pay, setPay] = useState('UPI'); const [upi, setUpi] = useState(''); const [card, setCard] = useState({ no: '', exp: '', cvv: '' }); const [bank, setBank] = useState('');
  const [collect, setCollect] = useState(true); const [ack, setAck] = useState<boolean>(!!(loc.state as { ack?: boolean } | null)?.ack);
  const [placing, setPlacing] = useState(false);
  const hasTrial = cart.some((l) => l.mode === 'trial');
  const hasPlants = cart.some((l) => getProduct(l.productId)?.family === 'plant');
  if (!cart.length) return <div className="container-r py-10"><Empty icon="cart" title="Nothing to check out" text="Your cart is empty." action={<Link className="btn-forest" to="/shop">Go shopping</Link>} /></div>;
  const deliveryFee = DELIVERY.find((d) => d.id === delivery)!.fee;
  const total = t.total + deliveryFee;

  const validateAddr = () => {
    const e: Record<string, string> = {};
    if (addr.name.trim().length < 2) e.name = 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(addr.email)) e.email = 'Please enter a valid email.';
    if (!/^[6-9]\d{9}$/.test(addr.phone)) e.phone = 'Enter a 10-digit Indian mobile number.';
    if (addr.line1.trim().length < 6) e.line1 = 'Please enter your house, street and area.';
    if (addr.city.trim().length < 2) e.city = 'Please enter your city.';
    const pin = checkPincode(addr.pincode);
    if (!pin.valid) e.pincode = 'Enter a valid 6-digit pincode.';
    else if (hasTrial && !pin.gardener) e.pincode = 'Trial plants deliver only to Hyderabad, Bengaluru and Pune pincodes for now.';
    setErrors(e); return !Object.keys(e).length;
  };
  const validatePay = () => {
    const e: Record<string, string> = {};
    if (pay === 'UPI' && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(upi)) e.upi = 'Enter a UPI ID like name@okbank.';
    if (pay === 'Card') { if (card.no.replace(/\s/g, '').length < 12) e.card = 'Enter a card number (any 16 digits work in this demo).'; if (!/^\d{2}\/\d{2}$/.test(card.exp)) e.exp = 'Use MM/YY.'; if (!/^\d{3}$/.test(card.cvv)) e.cvv = '3 digits.'; }
    if (pay === 'Net banking' && !bank) e.bank = 'Choose your bank.';
    if (pay === 'COD' && hasTrial) e.cod = 'Trial deposits cannot be paid by cash on delivery. Please choose another method.';
    setErrors(e); return !Object.keys(e).length;
  };
  const next = () => { if (step === 0 && !validateAddr()) return; if (step === 2 && !validatePay()) return; write('lastAddress', addr); setStep(step + 1); };

  const place = async () => {
    if (t.hasChem && !ack) { setErrors({ ack: 'Please confirm the safety acknowledgement.' }); return; }
    setPlacing(true); await new Promise((r) => setTimeout(r, 900));
    const id = 'RT-' + uid().slice(0, 6);
    const { email, ...address } = addr;
    const order: Order = {
      id, createdAt: new Date().toISOString(), email, address, deliveryOption: DELIVERY.find((d) => d.id === delivery)!.label, payment: pay, status: 'Placed', addToCollection: collect,
      lines: cart.map((l) => { const p = getProduct(l.productId)!; return { productId: p.id, name: p.name, variant: p.variants.find((v) => v.id === l.variantId)?.label, qty: l.qty, price: l.mode === 'trial' ? p.plant!.trialDeposit : effectivePrice(p, l.variantId), mode: l.mode }; }),
      subtotal: t.subtotal, discount: t.discount, delivery: t.delivery + deliveryFee, total, coupon: t.coupon?.ok ? t.coupon.code : undefined,
    };
    orders.add(order);
    cart.forEach((l) => {
      const p = getProduct(l.productId)!;
      if (l.mode === 'trial') { trials.add({ id: 'TR-' + uid().slice(0, 6), productId: p.id, productName: p.name, variant: p.variants.find((v) => v.id === l.variantId)?.label, email, createdAt: new Date().toISOString(), trialDays: p.plant!.trialDays, deposit: p.plant!.trialDeposit, price: effectivePrice(p, l.variantId), status: 'Requested', address }); track('trial_requested', { product_id: p.id }); }
      if (collect && p.family === 'plant' && l.mode === 'buy') collectionPlants.add({ id: uid('c'), name: p.name, productId: p.id, addedOn: new Date().toISOString(), source: 'rooted' });
      saveProduct({ ...p, stock: Math.max(0, p.stock - l.qty) });
    });
    track('purchase_completed', { transaction_id: id, value: total, currency: 'INR', items: cart.length });
    clearCart(); nav(`/order/${id}`, { replace: true });
  };

  const F = ({ id, label, type = 'text', half = false, ...rest }: { id: keyof typeof addr; label: string; type?: string; half?: boolean; inputMode?: 'numeric' | 'tel' | 'email'; maxLength?: number; autoComplete?: string }) => (
    <div className={half ? '' : 'sm:col-span-2'}><label className="label" htmlFor={`a-${id}`}>{label}</label><input id={`a-${id}`} type={type} className="input" value={addr[id]} aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `e-${id}` : undefined} onChange={(e) => setAddr({ ...addr, [id]: e.target.value })} {...rest} />{errors[id] && <p id={`e-${id}`} className="text-sm text-terra-600 mt-1">{errors[id]}</p>}</div>
  );

  return (
    <div className="container-r py-6">
      <h1>Checkout</h1>
      <ol className="mt-5 flex gap-2 text-sm overflow-x-auto" aria-label="Checkout steps">
        {STEPS.map((s, i) => <li key={s} className={`flex items-center gap-2 whitespace-nowrap ${i === step ? 'text-forest font-semibold' : i < step ? 'text-forest' : 'text-charcoal-500'}`} aria-current={i === step ? 'step' : undefined}><span className={`w-7 h-7 rounded-full grid place-items-center text-xs ${i <= step ? 'bg-forest text-cream' : 'bg-cream-300'}`}>{i < step ? <Icon name="check" className="w-4 h-4" /> : i + 1}</span>{s}{i < 3 && <span className="w-6 h-px bg-cream-300" />}</li>)}
      </ol>
      <div className="mt-6 grid lg:grid-cols-[1fr_380px] gap-8">
        <section className="card p-5 md:p-6">
          {step === 0 && (<>
            <h2 className="text-2xl">Delivery address</h2>
            {!user && <p className="text-sm mt-1 text-charcoal-500">Checking out as a guest. <Link to="/login" className="underline">Sign in</Link> to track orders and trials in your account.</p>}
            <div className="mt-4 grid sm:grid-cols-2 gap-4">
              {F({ id: 'name', label: 'Full name', autoComplete: 'name' })}{F({ id: 'email', label: 'Email', type: 'email', half: true, autoComplete: 'email' })}{F({ id: 'phone', label: 'Mobile number', type: 'tel', half: true, inputMode: 'tel', maxLength: 10, autoComplete: 'tel' })}
              {F({ id: 'line1', label: 'Flat, building, street, area', autoComplete: 'street-address' })}{F({ id: 'city', label: 'City', half: true, autoComplete: 'address-level2' })}{F({ id: 'pincode', label: 'Pincode', half: true, inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}
            </div>
          </>)}
          {step === 1 && (<>
            <h2 className="text-2xl">Delivery option</h2>
            <div className="mt-4 space-y-2">{DELIVERY.map((d) => <label key={d.id} className={`flex items-center justify-between gap-3 p-4 rounded-xl border cursor-pointer ${delivery === d.id ? 'border-forest bg-forest-50' : 'border-cream-300'}`}><span className="flex items-center gap-3"><input type="radio" name="del" checked={delivery === d.id} onChange={() => setDelivery(d.id)} />{d.label}</span><span>{d.fee ? `+${inr(d.fee)}` : t.delivery ? inr(t.delivery) : 'Free'}</span></label>)}</div>
            {hasPlants && <p className="mt-4 text-sm bg-sage-100 rounded-xl p-3 flex gap-2"><Icon name="box" className="w-5 h-5 text-forest shrink-0" />Plants are watered, wrapped and packed upright in protective, ventilated boxes.</p>}
          </>)}
          {step === 2 && (<>
            <h2 className="text-2xl">Payment</h2><div className="mt-1"><DemoNote /></div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Payment method">{['UPI', 'Card', 'Net banking', 'COD'].map((m) => <button key={m} role="radio" aria-checked={pay === m} onClick={() => setPay(m)} className={`p-3 rounded-xl border text-sm ${pay === m ? 'border-forest bg-forest-50 font-medium' : 'border-cream-300'}`}>{m === 'COD' ? 'Cash on delivery' : m}</button>)}</div>
            <div className="mt-4">
              {pay === 'UPI' && <div><label className="label" htmlFor="upi">UPI ID</label><input id="upi" className="input" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@okbank" />{errors.upi && <p className="text-sm text-terra-600 mt-1">{errors.upi}</p>}</div>}
              {pay === 'Card' && <div className="grid grid-cols-3 gap-3"><div className="col-span-3"><label className="label" htmlFor="cno">Card number</label><input id="cno" className="input" inputMode="numeric" value={card.no} onChange={(e) => setCard({ ...card, no: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })} placeholder="4111 1111 1111 1111" />{errors.card && <p className="text-sm text-terra-600 mt-1">{errors.card}</p>}</div><div className="col-span-2"><label className="label" htmlFor="cexp">Expiry</label><input id="cexp" className="input" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value.slice(0, 5) })} placeholder="MM/YY" />{errors.exp && <p className="text-sm text-terra-600 mt-1">{errors.exp}</p>}</div><div><label className="label" htmlFor="ccvv">CVV</label><input id="ccvv" className="input" inputMode="numeric" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 3) })} />{errors.cvv && <p className="text-sm text-terra-600 mt-1">{errors.cvv}</p>}</div></div>}
              {pay === 'Net banking' && <div><label className="label" htmlFor="bank">Bank</label><select id="bank" className="input" value={bank} onChange={(e) => setBank(e.target.value)}><option value="">Choose your bank</option>{['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank'].map((b) => <option key={b}>{b}</option>)}</select>{errors.bank && <p className="text-sm text-terra-600 mt-1">{errors.bank}</p>}</div>}
              {pay === 'COD' && <p className="text-sm">Pay in cash or UPI when your order arrives.{errors.cod && <span className="block text-terra-600 mt-1">{errors.cod}</span>}</p>}
            </div>
          </>)}
          {step === 3 && (<>
            <h2 className="text-2xl">Review your order</h2>
            <dl className="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
              <div className="bg-cream-200/60 rounded-xl p-3"><dt className="text-charcoal-500">Deliver to</dt><dd>{addr.name}, {addr.line1}, {addr.city} {addr.pincode}</dd><button className="underline text-xs mt-1" onClick={() => setStep(0)}>Change</button></div>
              <div className="bg-cream-200/60 rounded-xl p-3"><dt className="text-charcoal-500">Delivery</dt><dd>{DELIVERY.find((d) => d.id === delivery)?.label}</dd><button className="underline text-xs mt-1" onClick={() => setStep(1)}>Change</button></div>
              <div className="bg-cream-200/60 rounded-xl p-3"><dt className="text-charcoal-500">Payment</dt><dd>{pay}</dd><button className="underline text-xs mt-1" onClick={() => setStep(2)}>Change</button></div>
            </dl>
            {hasPlants && <label className="mt-5 flex items-start gap-3 p-4 rounded-xl border border-cream-300"><input type="checkbox" className="mt-1" checked={collect} onChange={(e) => setCollect(e.target.checked)} /><span><b>Add my ROOTED plants to my digital collection.</b><span className="block text-sm text-charcoal-500">So the Care Assistant can link the right care manual. You can remove them any time. We never send reminders.</span></span></label>}
            {t.hasChem && <label className="mt-3 flex gap-2 text-sm bg-[#FFF8E1] rounded-xl p-3"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1" />I understand some items are chemicals and will use them as directed, away from children and pets.</label>}
            {errors.ack && <p className="text-sm text-terra-600 mt-1" role="alert">{errors.ack}</p>}
          </>)}
          <div className="mt-6 flex justify-between gap-3">
            {step > 0 ? <button className="btn-ghost" onClick={() => setStep(step - 1)}>Back</button> : <Link to="/cart" className="btn-ghost">Back to cart</Link>}
            {step < 3 ? <button className="btn-forest" onClick={next}>Continue</button> : <button className="btn-primary" onClick={place} disabled={placing}>{placing ? 'Placing order…' : `Place order · ${inr(total)}`}</button>}
          </div>
        </section>
        <aside className="card p-5 h-fit" aria-label="Order summary">
          <h2 className="text-2xl">Order summary</h2>
          <ul className="mt-3 divide-y divide-cream-300">{cart.map((l) => { const p = getProduct(l.productId); if (!p) return null; const unit = l.mode === 'trial' ? p.plant!.trialDeposit : effectivePrice(p, l.variantId); return <li key={l.key} className="py-2 flex gap-3 items-center"><ProductImage product={p} className="w-12 h-12 rounded-lg overflow-hidden" /><span className="flex-1 text-sm">{p.name}{l.mode === 'trial' && <span className="badge bg-forest text-cream ml-1">Trial deposit</span>} <span className="text-charcoal-500">× {l.qty}</span></span><span className="text-sm">{inr(unit * l.qty)}</span></li>; })}</ul>
          <dl className="mt-3 space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(t.subtotal)}</dd></div>{t.discount > 0 && <div className="flex justify-between text-forest"><dt>Discount</dt><dd>−{inr(t.discount)}</dd></div>}<div className="flex justify-between"><dt>Delivery</dt><dd>{t.delivery + deliveryFee ? inr(t.delivery + deliveryFee) : 'Free'}</dd></div><div className="flex justify-between text-lg font-semibold pt-2 border-t border-cream-300"><dt>Total</dt><dd>{inr(total)}</dd></div></dl>
          <p className="mt-3 text-xs text-charcoal-500">Demo payment. No real charges.</p>
        </aside>
      </div>
    </div>
  );
}
