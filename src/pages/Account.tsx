import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/Store';
import { orders, trials, bookings, designs, collectionPlants, getProduct, posts, productPath, effectivePrice } from '../services/productService';
import { GARDENERS, TIME_SLOTS } from '../data/content';
import { read, write, remove } from '../services/storage';
import { track } from '../services/analytics';
import { useSeo } from '../hooks/useSeo';
import { Empty, Modal, ProductCard, ProductImage, inr, DemoNote } from '../components/ui';
import { Timeline } from './OrderConfirmation';
import { Collection } from './Care';
import Icon from '../components/Icon';
import type { Trial } from '../types';

const TABS = [['', 'Dashboard'], ['orders', 'Orders'], ['trials', 'My Trials'], ['bookings', 'My Bookings'], ['wishlist', 'Wishlist'], ['designs', 'Saved designs'], ['recommendations', 'Saved recommendations'], ['collection', 'Plant collection'], ['addresses', 'Addresses'], ['privacy', 'Privacy']] as const;
const fmt = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Account({ login = false }: { login?: boolean }) {
  const { user } = useStore(); const { tab = '' } = useParams();
  useSeo({ title: login || !user ? 'Sign in' : 'My account', description: 'Your ROOTED account', noindex: true });
  if (!user || login) return <Login />;
  return (
    <div className="container-r py-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">My account</p><h1 className="mt-1">Hello, {user.name.split(' ')[0]}</h1></div><SignOut /></div>
      <div className="mt-6 grid lg:grid-cols-[220px_1fr] gap-8">
        <nav aria-label="Account" className="flex lg:flex-col gap-1 overflow-x-auto">{TABS.map(([k, l]) => <Link key={k} to={`/account${k ? '/' + k : ''}`} aria-current={tab === k ? 'page' : undefined} className={`px-3 py-2.5 rounded-xl whitespace-nowrap text-sm ${tab === k ? 'bg-forest text-cream' : 'hover:bg-cream-200'}`}>{l}</Link>)}{user.isAdmin && <Link to="/admin" className="px-3 py-2.5 rounded-xl text-sm text-terra-600">Admin panel</Link>}</nav>
        <section>{{ '': <Dashboard />, orders: <Orders />, trials: <Trials />, bookings: <Bookings />, wishlist: <Wishlist />, designs: <Designs />, recommendations: <Recs />, collection: <Collection />, addresses: <Addresses />, privacy: <Privacy /> }[tab] ?? <Dashboard />}</section>
      </div>
    </div>
  );
}
function SignOut() { const { logout } = useStore(); const nav = useNavigate(); return <button className="btn-outline btn-sm" onClick={() => { logout(); nav('/'); }}><Icon name="logout" className="w-4 h-4" />Sign out</button>; }

function Login() {
  const { login, signup, user } = useStore(); const nav = useNavigate(); const [sp] = useSearchParams();
  const [mode, setMode] = useState<'in' | 'up'>('in'); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [name, setName] = useState(''); const [err, setErr] = useState('');
  const go = () => nav(sp.get('next') ?? (email.trim().toLowerCase() === 'admin@rooted.in' ? '/admin' : '/account'));
  if (user) return <div className="container-r py-10"><Empty title={`You are signed in as ${user.name}`} action={<Link to="/account" className="btn-forest">Go to my account</Link>} /></div>;
  return (
    <div className="container-r py-10 max-w-md">
      <h1 className="text-center">{mode === 'in' ? 'Welcome back' : 'Create your account'}</h1>
      <p className="text-center text-charcoal/75 mt-2">Track orders, trials, gardener visits and your saved designs.</p>
      <form className="card p-6 mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); setErr('');
        if (mode === 'up') { if (name.trim().length < 2) return setErr('Please enter your name.'); if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Please enter a valid email.'); if (pw.length < 6) return setErr('Use at least 6 characters for your password.'); signup(name.trim(), email); go(); }
        else { const r = login(email, pw); if (r) setErr(r); else go(); } }}>
        {mode === 'up' && <div><label className="label" htmlFor="ln">Name</label><input id="ln" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>}
        <div><label className="label" htmlFor="le">Email</label><input id="le" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><label className="label" htmlFor="lp">Password</label><input id="lp" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></div>
        {err && <p className="text-sm text-terra-600" role="alert">{err}</p>}
        <button className="btn-forest w-full">{mode === 'in' ? 'Sign in' : 'Create account'}</button>
        <p className="text-sm text-center">{mode === 'in' ? <>New here? <button type="button" className="underline" onClick={() => setMode('up')}>Create an account</button></> : <>Have an account? <button type="button" className="underline" onClick={() => setMode('in')}>Sign in</button></>}</p>
      </form>
      <div className="mt-4 text-sm bg-cream-200 rounded-xl p-4"><p className="font-medium">Demo accounts</p><p className="mt-1">Customer: any email and a password of 4+ characters (try <b>demo@rooted.in</b>).<br />Admin: <b>admin@rooted.in</b> / <b>rooted123</b></p></div>
    </div>
  );
}

function Dashboard() {
  const { user, wishlist } = useStore();
  const myTrials = trials.all().filter((t) => t.email === user!.email || t.email === 'guest');
  const pending = myTrials.filter((t) => t.status === 'Delivered' && trialDay(t) > t.trialDays);
  const cards = [['orders', 'Orders', orders.all().filter((o) => o.email === user!.email).length, 'box'], ['trials', 'Active trials', myTrials.filter((t) => ['Requested', 'Delivered'].includes(t.status)).length, 'leaf'], ['bookings', 'Upcoming visits', bookings.all().filter((b) => b.status !== 'Cancelled' && b.status !== 'Completed').length, 'calendar'], ['wishlist', 'Wishlist', wishlist.length, 'heart'], ['designs', 'Saved designs', designs.all().length, 'sparkle'], ['collection', 'Plants in collection', collectionPlants.all().length, 'care']] as const;
  return (
    <div>
      {pending.length > 0 && <div className="mb-5 rounded-2xl bg-terra-50 p-4 text-sm"><b>When you have a moment:</b> your trial of {pending.map((t) => t.productName).join(', ')} has ended. <Link to="/account/trials" className="underline">Keep it or return it</Link>. No rush.</div>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{cards.map(([k, l, n, i]) => <Link key={k} to={`/account/${k}`} className="card p-5 flex items-center gap-4 hover:shadow-lift"><span className="w-12 h-12 rounded-xl bg-sage-100 text-forest grid place-items-center"><Icon name={i} /></span><span><span className="block text-3xl font-serif text-forest">{n}</span><span className="text-sm text-charcoal-500">{l}</span></span></Link>)}</div>
    </div>
  );
}

function Orders() {
  const { user } = useStore(); const list = orders.all().filter((o) => o.email === user!.email || user!.isAdmin || o.email === read<{ email?: string }>('lastAddress', {}).email);
  if (!list.length) return <Empty icon="box" title="No orders yet" text="When you place an order it will show here with live tracking." action={<Link className="btn-forest" to="/shop">Start shopping</Link>} />;
  return <ul className="space-y-4">{list.map((o) => <li key={o.id} className="card p-5"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{o.id}</p><p className="text-sm text-charcoal-500">{fmt(o.createdAt)} · {o.lines.length} items · {o.payment}</p></div><p className="font-semibold">{inr(o.total)}</p></div><div className="mt-4"><Timeline status={o.status} /></div><ul className="mt-4 flex flex-wrap gap-2">{o.lines.map((l, i) => { const p = getProduct(l.productId); return p && <li key={i}><Link to={productPath(p)} title={l.name}><ProductImage product={p} className="w-14 h-14 rounded-lg overflow-hidden" /></Link></li>; })}</ul><Link to={`/order/${o.id}`} className="text-sm underline mt-3 inline-block">Order details</Link></li>)}</ul>;
}

export const trialDay = (t: Trial) => t.deliveredAt ? Math.floor((Date.now() - new Date(t.deliveredAt).getTime()) / 864e5) + 1 : 0;
function Trials() {
  const { user, toast } = useStore(); const [ret, setRet] = useState<Trial | null>(null); const [keep, setKeep] = useState<Trial | null>(null); const [slot, setSlot] = useState('');
  const list = trials.all().filter((t) => t.email === user!.email || t.email === 'guest' || user!.isAdmin);
  if (!list.length) return <Empty icon="leaf" title="No trials yet" text="Try eligible plants at home for 7 days before you decide." action={<Link className="btn-forest" to="/shop/plants?mode=trial">Browse trial plants</Link>} />;
  return (
    <div>
      <p className="text-sm text-charcoal/80 mb-4">Decide any time during the window. We will not send reminders.</p>
      <ul className="space-y-4">{list.map((t) => { const p = getProduct(t.productId); const day = trialDay(t); const over = t.status === 'Delivered' && day > t.trialDays; return (
        <li key={t.id} className="card p-5 flex flex-wrap gap-4">
          {p && <ProductImage product={p} className="w-20 h-20 rounded-xl overflow-hidden" />}
          <div className="flex-1 min-w-[200px]">
            <p className="font-medium">{t.productName} <span className="text-sm text-charcoal-500">{t.variant}</span></p>
            <p className="text-sm text-charcoal-500">{t.id} · deposit {inr(t.deposit)} · price {inr(t.price)}</p>
            <p className="mt-2"><span className={`badge ${t.status === 'Kept' ? 'bg-forest text-cream' : t.status === 'Returned' ? 'bg-cream-300 text-charcoal' : 'bg-sage-100 text-forest'}`}>{t.status}</span></p>
            {t.status === 'Delivered' && (<div className="mt-3"><p className="text-sm font-medium">{over ? `Trial window ended (${t.trialDays} days)` : `Day ${day} of ${t.trialDays}`}</p><div className="h-2 rounded-full bg-cream-300 mt-1 max-w-xs overflow-hidden"><div className="h-full bg-forest" style={{ width: `${Math.min(100, (day / t.trialDays) * 100)}%` }} /></div>{over && <p className="text-sm mt-2 text-terra-600">Whenever you are ready, choose keep or return below.</p>}</div>)}
            {t.status === 'Requested' && <p className="text-sm mt-2">On its way. Your trial starts on delivery. <button className="underline text-charcoal-500" onClick={() => trials.update(t.id, { status: 'Delivered', deliveredAt: new Date().toISOString() })}>Simulate delivery (demo)</button></p>}
            {t.status === 'Return requested' && <p className="text-sm mt-2">Pickup booked: {t.pickupSlot}. Deposit refunded within 5–7 days after pickup.</p>}
          </div>
          {t.status === 'Delivered' && <div className="flex flex-col gap-2"><button className="btn-forest btn-sm" onClick={() => setKeep(t)}>Keep it</button><button className="btn-outline btn-sm" onClick={() => setRet(t)}>Return it</button></div>}
        </li>); })}</ul>
      <Modal open={!!keep} onClose={() => setKeep(null)} title="Keep your plant">
        {keep && <div><p>Pay the remaining <b>{inr(keep.price - keep.deposit)}</b>. Your {inr(keep.deposit)} deposit is adjusted.</p><div className="mt-2"><DemoNote /></div><button className="btn-primary w-full mt-5" onClick={() => { trials.update(keep.id, { status: 'Kept' }); track('trial_kept', { trial_id: keep.id, product_id: keep.productId }); toast('Lovely. The plant is yours.'); setKeep(null); }}>Pay {inr(keep.price - keep.deposit)} (UPI demo)</button></div>}
      </Modal>
      <Modal open={!!ret} onClose={() => setRet(null)} title="Return your plant">
        {ret && <div><p>We will pick it up for free. Choose a slot:</p><div className="mt-3 grid grid-cols-2 gap-2">{[1, 2, 3].flatMap((d) => TIME_SLOTS.slice(0, 2).map((s) => { const date = new Date(Date.now() + d * 864e5).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }); const v = `${date}, ${s}`; return <button key={v} onClick={() => setSlot(v)} aria-pressed={slot === v} className={slot === v ? 'chip-on' : 'chip-off'}>{v}</button>; }))}</div>
          <p className="text-sm text-charcoal-500 mt-3">Your deposit of {inr(ret.deposit)} is refunded within 5–7 working days after pickup.</p>
          <button className="btn-forest w-full mt-4" disabled={!slot} onClick={() => { trials.update(ret.id, { status: 'Return requested', pickupSlot: slot }); track('trial_returned', { trial_id: ret.id, product_id: ret.productId }); toast('Pickup booked. Thanks for trying.'); setRet(null); setSlot(''); }}>Book free pickup</button></div>}
      </Modal>
    </div>
  );
}

function Bookings() {
  const list = bookings.all(); const today = new Date().toISOString().slice(0, 10);
  const [re, setRe] = useState<string | null>(null); const [d, setD] = useState(''); const [s, setS] = useState(TIME_SLOTS[0]); const { toast } = useStore();
  if (!list.length) return <Empty icon="calendar" title="No bookings yet" text="Book a gardener for setup, maintenance, pruning or pest care." action={<Link className="btn-forest" to="/services/book-a-gardener">Book a gardener</Link>} />;
  const up = list.filter((b) => b.date >= today && b.status !== 'Cancelled' && b.status !== 'Completed'); const past = list.filter((b) => !up.includes(b));
  const Row = ({ b }: { b: (typeof list)[number] }) => { const g = GARDENERS.find((x) => x.id === b.gardenerId); return (
    <li className="card p-5"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{b.service}</p><p className="text-sm text-charcoal-500">{b.id} · {fmt(b.date)}, {b.slot} · {g?.name}</p><p className="text-sm text-charcoal-500">{b.address.line1}, {b.address.city}</p></div><div className="text-right"><p className="font-semibold">{inr(b.estimate)}</p><span className="badge bg-sage-100 text-forest">{b.status}</span></div></div>
      {up.includes(b) && <div className="mt-3 flex gap-2"><button className="btn-outline btn-sm" onClick={() => { setRe(b.id); setD(b.date); setS(b.slot); }}>Reschedule</button><button className="btn-ghost btn-sm text-terra-600" onClick={() => { bookings.update(b.id, { status: 'Cancelled' }); toast('Booking cancelled. No charge.'); }}>Cancel</button></div>}</li>); };
  return (
    <div>
      <h2 className="text-2xl">Upcoming</h2>{up.length ? <ul className="mt-3 space-y-3">{up.map((b) => <Row key={b.id} b={b} />)}</ul> : <p className="mt-2 text-charcoal-500">No upcoming visits.</p>}
      <h2 className="text-2xl mt-8">Past and cancelled</h2>{past.length ? <ul className="mt-3 space-y-3">{past.map((b) => <Row key={b.id} b={b} />)}</ul> : <p className="mt-2 text-charcoal-500">Nothing yet.</p>}
      <Modal open={!!re} onClose={() => setRe(null)} title="Reschedule visit"><div className="space-y-3"><label className="label" htmlFor="rd">New date</label><input id="rd" type="date" className="input" min={today} value={d} onChange={(e) => setD(e.target.value)} /><label className="label" htmlFor="rs">Time slot</label><select id="rs" className="input" value={s} onChange={(e) => setS(e.target.value)}>{TIME_SLOTS.map((x) => <option key={x}>{x}</option>)}</select><button className="btn-forest w-full" onClick={() => { bookings.update(re!, { date: d, slot: s }); setRe(null); toast('Visit rescheduled'); }}>Save new time</button></div></Modal>
    </div>
  );
}

function Wishlist() {
  const { wishlist } = useStore(); const list = wishlist.map((id) => getProduct(id)).filter(Boolean);
  if (!list.length) return <Empty icon="heart" title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<Link className="btn-forest" to="/shop/plants">Browse plants</Link>} />;
  return <div className="grid grid-cols-2 md:grid-cols-3 gap-4">{list.map((p) => <ProductCard key={p!.id} p={p!} compact />)}</div>;
}

function Designs() {
  const list = designs.all(); const { addToCart, toast } = useStore();
  if (!list.length) return <Empty icon="sparkle" title="No saved designs" text="Design your space and save it to come back later." action={<Link className="btn-forest" to="/design-my-space">Design my space</Link>} />;
  return <ul className="grid md:grid-cols-2 gap-4">{list.map((d) => <li key={d.id} className="card overflow-hidden"><img src={d.image} alt={`Saved design: ${d.title}`} className="w-full aspect-[4/3] object-cover" /><div className="p-4"><p className="font-medium">{d.title}</p><p className="text-sm text-charcoal-500">{fmt(d.createdAt)} · {d.items.length} items shown · design total {inr(d.total)}</p><div className="mt-3 flex flex-wrap gap-2"><button className="btn-forest btn-sm" onClick={() => { d.items.forEach((i) => addToCart(i.productId, { silent: true })); toast('Items from this design added to cart', { label: 'Cart', to: '/cart' }); }}>Add items to cart</button><button className="btn-ghost btn-sm text-terra-600" onClick={() => designs.remove(d.id)}>Delete</button></div></div></li>)}</ul>;
}

function Recs() {
  const ids = [...new Set(designs.all().flatMap((d) => d.items.map((i) => i.productId)))].filter((id) => getProduct(id)?.family === 'plant');
  if (!ids.length) return <Empty icon="leaf" title="No saved recommendations" text="Plants from your saved designs appear here." action={<Link className="btn-forest" to="/design-my-space">Get recommendations</Link>} />;
  return <div className="grid grid-cols-2 md:grid-cols-3 gap-4">{ids.map((id) => <ProductCard key={id} p={getProduct(id)!} compact />)}</div>;
}

function Addresses() {
  const a = read<{ name: string; phone: string; line1: string; city: string; pincode: string } | null>('lastAddress', null);
  if (!a || !a.line1) return <Empty icon="map" title="No saved addresses" text="Your address is saved here after your first checkout." />;
  return <div className="card p-5 max-w-md"><p className="font-medium">{a.name}</p><p className="text-sm">{a.line1}, {a.city} {a.pincode}</p><p className="text-sm text-charcoal-500">{a.phone}</p><button className="btn-ghost btn-sm text-terra-600 mt-3" onClick={() => remove('lastAddress')}>Remove</button></div>;
}

function Privacy() {
  const { toast, user } = useStore();
  const photoCount = (read<{ photos?: string[] } | null>('designer:draft', null)?.photos?.length ?? 0) + designs.all().length + collectionPlants.all().filter((c) => c.photo).length + read<{ image?: string }[]>('chat', []).filter((m) => m.image).length;
  return (
    <div className="space-y-5 max-w-2xl">
      <div className="card p-5"><h2 className="text-2xl">Uploaded photos</h2><p className="text-sm mt-1">Room photos, saved design images, plant collection photos and chat photos stored in this browser: <b>{photoCount}</b>.</p>
        <button className="btn-outline btn-sm mt-3" onClick={() => {
          const draft = read<{ c: unknown; photos?: string[] } | null>('designer:draft', null); if (draft) write('designer:draft', { ...draft, photos: [] });
          designs.set([]); collectionPlants.set(collectionPlants.all().map(({ photo: _p, ...c }) => c));
          write('chat', read<{ image?: string }[]>('chat', []).map(({ image: _i, ...m }) => m));
          posts.set(posts.all().map((p) => (p.author === user?.name ? { ...p, image: undefined } : p)));
          toast('All your uploaded photos have been deleted');
        }}><Icon name="trash" className="w-4 h-4" />Delete all my photos</button></div>
      <div className="card p-5"><h2 className="text-2xl">Chat history</h2><p className="text-sm mt-1">Your Plant Care Assistant conversation is stored only in this browser.</p><button className="btn-outline btn-sm mt-3" onClick={() => { remove('chat'); toast('Chat history cleared'); }}>Clear chat history</button></div>
      <div className="card p-5"><h2 className="text-2xl">Notifications</h2><p className="text-sm mt-1">ROOTED never sends push notifications or watering reminders. Order emails only.</p></div>
      <p className="text-sm text-charcoal-500">Read our <Link className="underline" to="/policies/privacy">privacy policy</Link>.</p>
    </div>
  );
}
export { effectivePrice };
