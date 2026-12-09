import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Booking } from '../types';
import { GARDEN_SERVICES, CARE_PLANS, GARDENERS, SIZE_MULT, TIME_SLOTS, checkPincode, SERVICEABLE } from '../data/content';
import { bookings } from '../services/productService';
import { read, write, uid } from '../services/storage';
import { track } from '../services/analytics';
import { useSeo, breadcrumbLd } from '../hooks/useSeo';
import { useStore } from '../context/Store';
import { Breadcrumbs, DemoNote, inr, Stars, fileToDataUrl } from '../components/ui';
import { Avatar } from './Services';
import Icon from '../components/Icon';

const AREAS = ['Balcony', 'Terrace', 'Garden', 'Indoor plants', 'Office'];
const STEPS = ['Service', 'Your space', 'Date and time', 'Address', 'Gardener', 'Pay'];
const days = () => Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d; });
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function BookGardener() {
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: 'Book a Gardener', path: '/services/book-a-gardener' }];
  useSeo({ title: 'Book a Gardener Online', description: 'Choose a service, pick a date and time, and book a trained ROOTED gardener. From ₹399 per visit.', path: '/services/book-a-gardener', jsonLd: [breadcrumbLd(crumbs), { '@context': 'https://schema.org', '@type': 'Service', name: 'Book a Gardener', provider: { '@type': 'Organization', name: 'ROOTED' }, areaServed: SERVICEABLE.map((s) => s.city) }] });
  const [sp] = useSearchParams(); const { user } = useStore();
  const planId = sp.get('plan');
  const [step, setStep] = useState(0);
  const [service, setService] = useState(sp.get('service') ?? (planId ? 'maintenance' : ''));
  const [plan, setPlan] = useState(planId ?? '');
  const [area, setArea] = useState('Balcony'); const [size, setSize] = useState(Object.keys(SIZE_MULT)[0]);
  const [date, setDate] = useState(''); const [slot, setSlot] = useState('');
  const [addr, setAddr] = useState(() => { const a = read<{ name: string; phone: string; line1: string; city: string; pincode: string } | null>('lastAddress', null); return { name: a?.name ?? user?.name ?? '', phone: a?.phone ?? '', line1: a?.line1 ?? '', city: a?.city ?? '', pincode: a?.pincode ?? '' }; });
  const [note, setNote] = useState(''); const [photo, setPhoto] = useState<string>();
  const [gardener, setGardener] = useState('best'); const [pay, setPay] = useState<'paid' | 'after'>('after');
  const [err, setErr] = useState(''); const [done, setDone] = useState<Booking | null>(null);
  const svc = GARDEN_SERVICES.find((s) => s.id === service); const pl = CARE_PLANS.find((p) => p.id === plan);
  const estimate = pl ? pl.price : svc ? Math.round((svc.price * SIZE_MULT[size]) / 10) * 10 - (SIZE_MULT[size] > 1 ? 1 : 0) : 0;
  const pin = checkPincode(addr.pincode);
  const full = useMemo(() => new Set(days().flatMap((d, i) => TIME_SLOTS.filter((_, j) => (i * 3 + j) % 5 === 0).map((s) => ymd(d) + s))), []);
  const cityGardeners = GARDENERS.filter((g) => !pin.city || g.city === pin.city || (pin.city === 'Secunderabad' && g.city === 'Hyderabad'));

  const next = () => {
    setErr('');
    if (step === 0 && !svc) return setErr('Choose a service.');
    if (step === 2 && (!date || !slot)) return setErr('Pick a date and a time slot.');
    if (step === 3) {
      if (addr.name.trim().length < 2 || !/^[6-9]\d{9}$/.test(addr.phone) || addr.line1.trim().length < 6) return setErr('Please fill in your name, a 10-digit mobile number and address.');
      if (!pin.valid) return setErr('Enter a valid 6-digit pincode.');
      if (!pin.gardener) return setErr(`Sorry, gardener visits are not available at ${addr.pincode} yet. We currently visit ${SERVICEABLE.map((s) => s.city).join(', ')}.`);
    }
    setStep(step + 1);
  };
  const confirm = async () => {
    const g = gardener === 'best' ? (cityGardeners.find((x) => x.specialities.join(' ').toLowerCase().includes(area.toLowerCase().split(' ')[0])) ?? cityGardeners[0] ?? GARDENERS[0]).id : gardener;
    const b: Booking = { id: 'BK-' + uid().slice(0, 6), createdAt: new Date().toISOString(), email: user?.email ?? 'guest', service: (pl ? `${pl.name} Care Plan · ` : '') + svc!.name, areaType: area, size, date, slot, address: { ...addr, city: addr.city || pin.city }, gardenerId: g, note, photo, estimate, payment: pay, status: 'Confirmed' };
    await new Promise((r) => setTimeout(r, 700));
    bookings.add(b); write('lastAddress', { ...addr }); track('gardener_booked', { service: svc!.id, plan: plan || undefined, value: estimate }); setDone(b);
  };

  if (done) { const g = GARDENERS.find((x) => x.id === done.gardenerId)!; return (
    <div className="container-r py-10 max-w-2xl text-center">
      <span className="mx-auto w-16 h-16 rounded-full bg-forest text-cream grid place-items-center"><Icon name="check" className="w-8 h-8" /></span>
      <h1 className="mt-4">Your visit is booked</h1>
      <p className="mt-2">Booking ID <b>{done.id}</b></p>
      <div className="card p-5 mt-6 text-left space-y-2 text-sm">
        <p><b>{done.service}</b> · {done.areaType}, {done.size}</p>
        <p>{new Date(done.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}, {done.slot}</p>
        <p>{done.address.line1}, {done.address.city} {done.address.pincode}</p>
        <div className="flex items-center gap-3 pt-2"><Avatar name={g.name} hue={g.hue} size="w-12 h-12" /><div><p className="font-medium">{g.name}</p><p className="text-charcoal-500">{g.years} years · {g.languages.join(', ')}</p></div></div>
        <p className="pt-2">Estimate {inr(done.estimate)} · {done.payment === 'paid' ? 'Paid (demo)' : 'Pay after the visit'}</p>
      </div>
      <p className="mt-4 text-sm text-charcoal-500">You can reschedule or cancel from My Bookings. We will not send reminders; your gardener calls only if they are running late.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/account/bookings" className="btn-forest">My Bookings</Link><Link to="/" className="btn-outline">Back to home</Link></div>
    </div>); }

  return (
    <div className="container-r max-w-4xl">
      <Breadcrumbs items={crumbs} />
      <h1>Book a gardener</h1>
      <ol className="mt-5 flex gap-1 overflow-x-auto text-xs sm:text-sm" aria-label="Booking steps">{STEPS.map((s, i) => <li key={s} className={`flex-1 min-w-[70px] ${i <= step ? 'text-forest font-medium' : 'text-charcoal-500'}`} aria-current={i === step ? 'step' : undefined}><div className={`h-1.5 rounded-full ${i <= step ? 'bg-forest' : 'bg-cream-300'}`} /><span className="block mt-1">{s}</span></li>)}</ol>
      <section className="card p-5 md:p-7 mt-6">
        {step === 0 && (<>
          <h2 className="text-2xl">What do you need?</h2>
          {pl && <p className="mt-2 text-sm bg-sage-100 rounded-xl p-3">You chose the <b>{pl.name} Monthly Care Plan</b> ({inr(pl.price)}/month, {pl.visits}). Book your first visit below. <button className="underline" onClick={() => setPlan('')}>Book a single visit instead</button></p>}
          <div className="mt-4 grid sm:grid-cols-2 gap-2">{GARDEN_SERVICES.map((s) => <button key={s.id} onClick={() => setService(s.id)} aria-pressed={service === s.id} className={`text-left p-4 rounded-xl border ${service === s.id ? 'border-forest bg-forest-50' : 'border-cream-300 bg-white'}`}><span className="font-medium block">{s.name}</span><span className="text-sm text-charcoal-500">{s.blurb}</span><span className="text-sm block mt-1">From {inr(s.price)} · {s.duration}</span></button>)}</div>
          {!pl && <p className="mt-4 text-sm">Need regular help? <Link to="/services#plans" className="underline">Monthly Care Plans</Link> start at ₹799.</p>}
        </>)}
        {step === 1 && (<>
          <h2 className="text-2xl">Tell us about the space</h2>
          <fieldset className="mt-4"><legend className="label">Area type</legend><div className="flex flex-wrap gap-2">{AREAS.map((a) => <button key={a} onClick={() => setArea(a)} aria-pressed={area === a} className={area === a ? 'chip-on' : 'chip-off'}>{a}</button>)}</div></fieldset>
          <fieldset className="mt-4"><legend className="label">Approximate size</legend><div className="grid sm:grid-cols-2 gap-2">{Object.keys(SIZE_MULT).map((s) => <label key={s} className={`p-3 rounded-xl border flex gap-2 cursor-pointer ${size === s ? 'border-forest bg-forest-50' : 'border-cream-300'}`}><input type="radio" name="size" checked={size === s} onChange={() => setSize(s)} />{s}</label>)}</div></fieldset>
          <div className="mt-4"><label className="label" htmlFor="note">Anything we should know? (optional)</label><textarea id="note" className="input min-h-[80px] py-2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Mealybugs on hibiscus, 3rd floor, no lift" /></div>
          <div className="mt-3"><label className="label" htmlFor="bphoto">Add a photo (optional)</label><input id="bphoto" type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await fileToDataUrl(f, 700, 0.7)); }} />{photo && <img src={photo} alt="Photo of the space you uploaded" className="mt-2 w-28 h-20 object-cover rounded-lg" />}</div>
        </>)}
        {step === 2 && (<>
          <h2 className="text-2xl">Pick a date and time</h2>
          <div className="mt-4 grid grid-cols-4 sm:grid-cols-7 gap-2" role="radiogroup" aria-label="Date">{days().map((d) => { const k = ymd(d); return <button key={k} role="radio" aria-checked={date === k} onClick={() => { setDate(k); setSlot(''); }} className={`rounded-xl border p-2 text-center ${date === k ? 'border-forest bg-forest text-cream' : 'border-cream-300 bg-white'}`}><span className="block text-xs">{d.toLocaleDateString('en-IN', { weekday: 'short' })}</span><span className="block text-lg font-semibold">{d.getDate()}</span><span className="block text-xs">{d.toLocaleDateString('en-IN', { month: 'short' })}</span></button>; })}</div>
          {date && <fieldset className="mt-5"><legend className="label">Time slot</legend><div className="flex flex-wrap gap-2">{TIME_SLOTS.map((s) => { const isFull = full.has(date + s); return <button key={s} disabled={isFull} onClick={() => setSlot(s)} aria-pressed={slot === s} className={`${slot === s ? 'chip-on' : 'chip-off'} disabled:opacity-40 disabled:line-through`}>{s}{isFull ? ' (full)' : ''}</button>; })}</div></fieldset>}
        </>)}
        {step === 3 && (<>
          <h2 className="text-2xl">Where should we come?</h2>
          <div className="mt-4 grid sm:grid-cols-2 gap-3">
            <div><label className="label" htmlFor="bn">Name</label><input id="bn" className="input" value={addr.name} onChange={(e) => setAddr({ ...addr, name: e.target.value })} autoComplete="name" /></div>
            <div><label className="label" htmlFor="bp">Mobile</label><input id="bp" className="input" inputMode="tel" maxLength={10} value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value.replace(/\D/g, '') })} autoComplete="tel" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="bl">Flat, building, street, area</label><input id="bl" className="input" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} autoComplete="street-address" /></div>
            <div><label className="label" htmlFor="bc">City</label><input id="bc" className="input" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} /></div>
            <div><label className="label" htmlFor="bpin">Pincode</label><input id="bpin" className="input" inputMode="numeric" maxLength={6} value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value.replace(/\D/g, '') })} />
              {addr.pincode.length === 6 && <p className={`text-sm mt-1 ${pin.gardener ? 'text-forest' : 'text-terra-600'}`} role="status">{pin.gardener ? `We visit ${pin.city}.` : pin.valid ? 'Not serviceable yet.' : 'Invalid pincode.'}</p>}</div>
          </div>
          <p className="mt-3 text-sm text-charcoal-500">Serviceable sample cities: {SERVICEABLE.map((s) => `${s.city} (${s.prefixes[0]}xxx)`).join(', ')}.</p>
        </>)}
        {step === 4 && (<>
          <h2 className="text-2xl">Choose your gardener</h2>
          <div className="mt-4 grid sm:grid-cols-2 gap-2">
            <label className={`p-4 rounded-xl border flex gap-3 cursor-pointer ${gardener === 'best' ? 'border-forest bg-forest-50' : 'border-cream-300'}`}><input type="radio" name="g" checked={gardener === 'best'} onChange={() => setGardener('best')} /><span><b>Assign best match</b><span className="block text-sm text-charcoal-500">We pick the available gardener whose specialities fit your job.</span></span></label>
            {cityGardeners.map((g) => <label key={g.id} className={`p-4 rounded-xl border flex gap-3 cursor-pointer ${gardener === g.id ? 'border-forest bg-forest-50' : 'border-cream-300'}`}><input type="radio" name="g" checked={gardener === g.id} onChange={() => setGardener(g.id)} /><Avatar name={g.name} hue={g.hue} size="w-12 h-12" /><span><b>{g.name}</b><span className="block text-xs text-charcoal-500">{g.years} yrs · {g.specialities.join(', ')}</span><Stars value={g.rating} size="w-3 h-3" /><span className="block text-xs text-charcoal-500">{g.languages.join(', ')}</span></span></label>)}
          </div>
        </>)}
        {step === 5 && (<>
          <h2 className="text-2xl">Price estimate</h2>
          <dl className="mt-4 text-sm space-y-1"><div className="flex justify-between"><dt>{pl ? `${pl.name} Care Plan (monthly)` : svc?.name}</dt><dd>{pl ? inr(pl.price) : inr(svc!.price)}</dd></div>{!pl && SIZE_MULT[size] > 1 && <div className="flex justify-between"><dt>Size adjustment ({size})</dt><dd>×{SIZE_MULT[size]}</dd></div>}<div className="flex justify-between text-lg font-semibold border-t border-cream-300 pt-2"><dt>Estimate</dt><dd>{inr(estimate)}</dd></div></dl>
          <p className="text-xs text-charcoal-500 mt-1">Final price is confirmed by the gardener on site before any extra work. Sample pricing.</p>
          <fieldset className="mt-5"><legend className="label">Payment</legend><div className="grid sm:grid-cols-2 gap-2"><label className={`p-3 rounded-xl border flex gap-2 ${pay === 'after' ? 'border-forest bg-forest-50' : 'border-cream-300'}`}><input type="radio" checked={pay === 'after'} onChange={() => setPay('after')} />Pay after the visit (UPI or cash)</label><label className={`p-3 rounded-xl border flex gap-2 ${pay === 'paid' ? 'border-forest bg-forest-50' : 'border-cream-300'}`}><input type="radio" checked={pay === 'paid'} onChange={() => setPay('paid')} />Pay now (mock UPI)</label></div></fieldset>
          <div className="mt-3"><DemoNote /></div>
        </>)}
        {err && <p className="mt-4 text-sm text-terra-600" role="alert">{err}</p>}
        <div className="mt-6 flex justify-between gap-3">{step > 0 ? <button className="btn-ghost" onClick={() => setStep(step - 1)}>Back</button> : <Link to="/services" className="btn-ghost">All services</Link>}{step < 5 ? <button className="btn-forest" onClick={next}>Continue</button> : <button className="btn-primary" onClick={confirm}>Confirm booking · {inr(estimate)}</button>}</div>
      </section>
      {(svc || pl) && step > 0 && step < 5 && <p className="mt-3 text-sm text-charcoal-500">Current estimate: {inr(estimate)}</p>}
    </div>
  );
}
