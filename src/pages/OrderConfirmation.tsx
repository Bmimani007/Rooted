import { Link, useParams } from 'react-router-dom';
import { orders, getProduct } from '../services/productService';
import { useSeo } from '../hooks/useSeo';
import { Empty, ProductImage, inr, DemoNote } from '../components/ui';
import Icon from '../components/Icon';

export const TIMELINE = ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'] as const;
export function Timeline({ status }: { status: string }) {
  const idx = TIMELINE.indexOf(status as (typeof TIMELINE)[number]);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order tracking">
      {TIMELINE.map((s, i) => <li key={s} className="text-center" aria-current={i === idx ? 'step' : undefined}><div className={`h-1.5 rounded-full ${i <= idx ? 'bg-forest' : 'bg-cream-300'}`} /><span className={`block mt-2 text-[11px] sm:text-xs ${i <= idx ? 'text-forest font-medium' : 'text-charcoal-500'}`}>{s}</span></li>)}
    </ol>
  );
}

export default function OrderConfirmation() {
  const { id } = useParams(); const o = id ? orders.get(id) : undefined;
  useSeo({ title: 'Order confirmed', description: 'Your ROOTED order', noindex: true });
  if (!o) return <div className="container-r py-10"><Empty title="Order not found" text="We could not find that order in this browser." action={<Link to="/account/orders" className="btn-forest">My orders</Link>} /></div>;
  const hasTrial = o.lines.some((l) => l.mode === 'trial');
  return (
    <div className="container-r py-10 max-w-3xl">
      <div className="text-center"><span className="mx-auto w-16 h-16 rounded-full bg-forest text-cream grid place-items-center"><Icon name="check" className="w-8 h-8" /></span><h1 className="mt-4">Thank you! Your order is placed.</h1><p className="mt-2 text-charcoal/80">Order ID <b>{o.id}</b> · A confirmation has been sent to {o.email} (demo).</p><div className="mt-2"><DemoNote /></div></div>
      <div className="card p-5 mt-8"><h2 className="text-2xl mb-4">Tracking</h2><Timeline status={o.status} /><p className="mt-4 text-sm text-charcoal/80 flex gap-2"><Icon name="box" className="w-5 h-5 text-forest shrink-0" />Plants travel in protective packaging, watered and upright. If anything arrives damaged, send us a photo within 48 hours.</p></div>
      <div className="card p-5 mt-5">
        <h2 className="text-2xl">Items</h2>
        <ul className="mt-3 divide-y divide-cream-300">{o.lines.map((l, i) => { const p = getProduct(l.productId); return <li key={i} className="py-3 flex items-center gap-3">{p && <ProductImage product={p} className="w-14 h-14 rounded-lg overflow-hidden" />}<span className="flex-1">{l.name}{l.variant && <span className="text-sm text-charcoal-500"> · {l.variant}</span>}{l.mode === 'trial' && <span className="badge bg-forest text-cream ml-2">Trial</span>} × {l.qty}</span><span>{inr(l.price * l.qty)}</span></li>; })}</ul>
        <p className="mt-3 text-right text-lg font-semibold">Total paid {inr(o.total)}</p>
      </div>
      {hasTrial && <p className="mt-5 bg-sage-100 rounded-xl p-4 text-sm">Your trial starts when the plant is delivered. Visit <Link to="/account/trials" className="underline font-medium">My Trials</Link> any time to see the day count and keep or return it.</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3"><Link to="/account/orders" className="btn-forest">View my orders</Link><Link to="/care" className="btn-outline">Get care tips</Link><Link to="/shop" className="btn-ghost">Keep shopping</Link></div>
    </div>
  );
}
