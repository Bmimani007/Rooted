import { Link } from 'react-router-dom';
import { GARDEN_SERVICES, CARE_PLANS, GARDENERS, SERVICEABLE } from '../data/content';
import { useSeo, breadcrumbLd } from '../hooks/useSeo';
import { Breadcrumbs, PageHeader, inr, Stars, Reveal } from '../components/ui';
import Icon from '../components/Icon';

export function Avatar({ name, hue, size = 'w-16 h-16' }: { name: string; hue: number; size?: string }) {
  return <span className={`${size} rounded-full grid place-items-center font-serif text-2xl text-white shrink-0`} style={{ background: `hsl(${hue} 35% 40%)` }} aria-hidden="true">{name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>;
}

export default function Services() {
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }];
  useSeo({ title: 'Gardener Services in Hyderabad · Plant Care at Home', description: 'Book a trained gardener for balcony setup, monthly maintenance, pruning, repotting and pest treatment. Visits from ₹399. Monthly Care Plans from ₹799.', path: '/services',
    jsonLd: [breadcrumbLd(crumbs), { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Gardening and plant care', name: 'Book a Gardener', provider: { '@type': 'Organization', name: 'ROOTED' }, areaServed: SERVICEABLE.map((s) => s.city), offers: { '@type': 'Offer', priceCurrency: 'INR', price: 399, description: 'Visits from ₹399' } }] });
  return (
    <div className="container-r">
      <Breadcrumbs items={crumbs} />
      <PageHeader eyebrow="Care and maintenance" title="Book a gardener" intro="Trained, background-checked gardeners for your balcony, terrace, garden or indoor plants. On-demand only: you book when you need help, we never nag." >
        <div className="mt-5 flex flex-wrap gap-3"><Link to="/services/book-a-gardener" className="btn-primary">Book a visit</Link><a href="#plans" className="btn-outline" onClick={(e) => { e.preventDefault(); document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' }); }}>See Monthly Care Plans</a></div>
      </PageHeader>
      <section aria-labelledby="svc-h"><h2 id="svc-h">Services</h2>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{GARDEN_SERVICES.map((s) => <Reveal key={s.id}><Link to={`/services/book-a-gardener?service=${s.id}`} className="card p-5 block h-full hover:shadow-lift"><h3 className="text-2xl">{s.name}</h3><p className="text-sm text-charcoal/75 mt-1">{s.blurb}</p><p className="mt-3 text-sm"><b>From {inr(s.price)}</b> · {s.duration}</p></Link></Reveal>)}</div>
      </section>
      <section id="plans" className="mt-14 scroll-mt-28" aria-labelledby="plans-h"><h2 id="plans-h">Monthly Care Plans</h2><p className="text-charcoal/75 mt-1">Regular visits at a lower price. Cancel any time. We schedule each visit with you; there are no automatic reminders.</p>
        <div className="mt-6 grid md:grid-cols-3 gap-5">{CARE_PLANS.map((p) => (
          <div key={p.id} className={`rounded-2xl p-6 ${p.popular ? 'bg-forest text-cream' : 'card'}`}>
            {p.popular && <span className="badge bg-terra text-white">Most popular</span>}
            <h3 className={`text-3xl mt-2 ${p.popular ? 'text-cream' : ''}`}>{p.name}</h3><p className="mt-1"><span className="text-3xl font-semibold">{inr(p.price)}</span>/month · {p.visits}</p>
            <ul className="mt-4 space-y-2 text-sm">{p.perks.map((x) => <li key={x} className="flex gap-2"><Icon name="check" className={`w-4 h-4 mt-0.5 ${p.popular ? 'text-sage' : 'text-forest'}`} />{x}</li>)}</ul>
            <Link to={`/services/book-a-gardener?plan=${p.id}`} className={`mt-6 w-full ${p.popular ? 'btn-primary' : 'btn-outline'}`}>Choose {p.name}</Link>
          </div>))}</div>
        <p className="mt-3 text-xs text-charcoal-500">Sample pricing for a demo.</p>
      </section>
      <section className="mt-14" aria-labelledby="gard-h"><h2 id="gard-h">Meet our gardeners</h2>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{GARDENERS.map((g) => (
          <div key={g.id} className="card p-5 flex gap-4"><Avatar name={g.name} hue={g.hue} /><div><h3 className="text-2xl">{g.name}</h3><p className="text-sm text-charcoal-500">{g.years} years · {g.city} · {g.jobs} visits</p><Stars value={g.rating} size="w-3.5 h-3.5" /><p className="text-sm mt-1">{g.specialities.join(', ')}</p><p className="text-xs text-charcoal-500 mt-1">Speaks {g.languages.join(', ')}</p></div></div>))}</div>
        <p className="mt-3 text-xs text-charcoal-500">Sample profiles for a demo.</p>
      </section>
      <section className="mt-14 rounded-2xl bg-sage-100 p-6 md:p-10 grid md:grid-cols-2 gap-6 items-center">
        <div><h2>Where we visit</h2><p className="mt-2 text-charcoal/80">{SERVICEABLE.map((s) => s.city).join(', ')}. Enter your pincode while booking to check.</p></div>
        <div className="flex flex-wrap gap-2">{['Free re-visit if a treatment fails in 14 days', 'Pay after the visit', 'Reschedule free up to 4 hours before'].map((t) => <span key={t} className="bg-white rounded-xl px-3 py-2 text-sm">{t}</span>)}</div>
      </section>
    </div>
  );
}
