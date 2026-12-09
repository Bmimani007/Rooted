import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FAQS, MAX_ACTIVE_TRIALS } from '../data/content';
import { getAllProducts, isTrialEligible, PHOTOS, getProduct } from '../services/productService';
import { useSeo, breadcrumbLd } from '../hooks/useSeo';
import { Accordion, Breadcrumbs, PageHeader, ProductCard, fileToDataUrl } from '../components/ui';
import { artDataUrl } from '../lib/art';
import Icon from '../components/Icon';
import NotFound from './NotFound';
import aboutData from '../data/about.json';

type Page = 'trial' | 'about' | 'contact' | 'faq' | 'policy' | 'credits';
export default function Info({ page }: { page: Page }) {
  const { policy } = useParams();
  if (page === 'trial') return <TrialRules />;
  if (page === 'about') return <About />;
  if (page === 'contact') return <Contact />;
  if (page === 'faq') return <Faq />;
  if (page === 'credits') return <Credits />;
  const p = POLICIES[policy ?? ''];
  if (!p) return <NotFound />;
  return <Policy slug={policy!} {...p} />;
}

function Shell({ title, intro, path, crumb, children, jsonLd, description }: { title: string; intro?: string; path: string; crumb: string; children: ReactNode; jsonLd?: object; description: string }) {
  const crumbs = [{ name: 'Home', path: '/' }, { name: crumb, path }];
  useSeo({ title, description, path, jsonLd: jsonLd ? [breadcrumbLd(crumbs), jsonLd] : breadcrumbLd(crumbs) });
  return <div className="container-r"><Breadcrumbs items={crumbs} /><PageHeader title={title} intro={intro} /><div className="pb-6">{children}</div></div>;
}

function TrialRules() {
  const plants = getAllProducts().filter(isTrialEligible).slice(0, 4);
  return (
    <Shell title="Try plants at home" crumb="Trial program" path="/trial" description="How the ROOTED plant trial works: refundable deposit, 7-day trial, keep or return with free pickup." intro="Live with a plant before you commit. If it does not suit your space, we pick it up for free.">
      <ol className="grid md:grid-cols-4 gap-4">{[['Choose a plant', 'Look for the “Try at home” button on eligible plants.'], ['Pay a small deposit', 'Usually about 30% of the price, fully refundable.'], ['Live with it', 'Most trials last 7 days (some 10). See “Day X of Y” in My Trials.'], ['Keep or return', 'Keep it and pay the balance, or book a free pickup.']].map(([t, d], i) => <li key={t} className="card p-5"><span className="w-9 h-9 rounded-full bg-forest text-cream grid place-items-center font-semibold">{i + 1}</span><h2 className="text-2xl mt-3">{t}</h2><p className="text-sm mt-1 text-charcoal/80">{d}</p></li>)}</ol>
      <section className="mt-10 grid md:grid-cols-2 gap-6 prose-r">
        <div><h2>Trial rules</h2><ul><li><b>Eligibility:</b> plants marked “Try at home”, delivered to Hyderabad, Bengaluru or Pune pincodes.</li><li><b>Limit:</b> up to {MAX_ACTIVE_TRIALS} trial plants at a time per account.</li><li><b>Condition on return:</b> the plant should be alive and reasonably cared for. A few yellow leaves are fine.</li><li><b>Deposit refund:</b> within 5–7 working days of pickup, to the original payment method.</li><li><b>Keeping it:</b> pay the remaining price any time during the window. Your deposit is adjusted.</li><li><b>No decision?</b> We show a gentle note in your account. We never send popups or push notifications. If there is still no decision 3 days after the window, we will email once to ask.</li></ul></div>
        <div><h2>Good to know</h2><p>Trials are not available with cash on delivery. Pots added to a trial order are sold normally. If the plant arrives damaged, that is a replacement, not a trial return. See the full <Link to="/policies/trial" className="underline">trial policy</Link>.</p></div>
      </section>
      <h2 className="mt-10">Plants you can try</h2>
      <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-4">{plants.map((p) => <ProductCard key={p.id} p={p} compact />)}</div>
      <div className="mt-6"><Link to="/shop/plants?mode=trial" className="btn-forest">See all trial plants</Link></div>
    </Shell>
  );
}

// ---- About page content comes from src/data/about.json, so photos, names and designations can be edited without touching code ----
interface TeamMember { name: string; designation: string; photo?: string }
const ABOUT = aboutData as { aboutPhoto?: { src?: string; alt?: string; credit?: string; creditLink?: string }; teamHeading?: string; teamIntro?: string; team?: TeamMember[] };
/** "team/asha.jpg" -> served from public/; full http(s) links and data: URLs are used as they are. */
const publicUrl = (p?: string) => (!p ? '' : /^(https?:|data:)/.test(p) ? p : `${import.meta.env.BASE_URL}${p.replace(/^\/+/, '').replace(/^public\//, '')}`);
const initials = (name: string) => name.split(/\s+/).filter((w) => w && w.toLowerCase() !== 'member' && w.toLowerCase() !== 'name').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'R';

function AboutPhoto() {
  const ph = ABOUT.aboutPhoto; const src = publicUrl(ph?.src); const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className="rounded-2xl bg-sage-100 aspect-[4/3] grid place-items-center"><img src={artDataUrl({ type: 'bonsai' }, 'about')} alt="Illustration of a bonsai tree with visible roots" className="h-4/5" /></div>;
  return (
    <figure>
      <img src={src} alt={ph?.alt || 'ROOTED'} onError={() => setFailed(true)} className="rounded-2xl aspect-[4/3] w-full object-cover bg-sage-100" loading="lazy" />
      {ph?.credit && <figcaption className="mt-2 text-xs text-charcoal-500">{ph.creditLink ? <a href={ph.creditLink} target="_blank" rel="noopener noreferrer" className="underline">{ph.credit}</a> : ph.credit}</figcaption>}
    </figure>
  );
}

function MemberPhoto({ m }: { m: TeamMember }) {
  const src = publicUrl(m.photo); const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className="aspect-square rounded-2xl bg-sage-100 grid place-items-center font-serif text-5xl text-forest" aria-hidden="true">{initials(m.name)}</div>;
  return <img src={src} alt={`${m.name}, ${m.designation}`} onError={() => setFailed(true)} loading="lazy" className="aspect-square w-full rounded-2xl object-cover bg-sage-100" />;
}

function Team() {
  const team = ABOUT.team ?? [];
  if (!team.length) return null;
  return (
    <section className="mt-12" aria-labelledby="team-h">
      <h2 id="team-h">{ABOUT.teamHeading || 'The people behind ROOTED'}</h2>
      {ABOUT.teamIntro && <p className="mt-2 text-charcoal/80 max-w-2xl">{ABOUT.teamIntro}</p>}
      <ul className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-5">
        {team.map((m, i) => (
          <li key={i} className="card p-4">
            <MemberPhoto m={m} />
            <p className="mt-3 font-serif text-xl text-forest leading-tight">{m.name}</p>
            <p className="text-sm text-charcoal/80 mt-0.5">{m.designation}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function About() {
  return (
    <Shell title="About ROOTED" crumb="About" path="/about" description="ROOTED makes green living a natural part of every home in urban India: AI-assisted plant choices, honest care help and gardeners on demand.">
      <div className="grid lg:grid-cols-2 gap-10 items-center">
        <div className="prose-r">
          <h2>Why “Rooted”</h2>
          <p>A plant’s roots anchor it, draw in nourishment and quietly shape how well everything above the soil grows. We think the same is true for the green things in our homes: get the basics right, the light, the pot, the care, and everything else follows.</p>
          <p>ROOTED started with a simple frustration. Most people in Indian cities buy a plant because it looks lovely in a photo, put it in a spot it hates, and blame themselves when it dies. We wanted to start from your space instead.</p>
        </div>
        <AboutPhoto />
      </div>
      <div className="mt-12 grid md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-forest text-cream p-8"><p className="text-sage text-sm">Vision</p><p className="font-serif text-3xl mt-2">To make green living a natural part of every home.</p></div>
        <div className="card p-8"><p className="text-sage-600 text-sm">Mission</p><p className="font-serif text-2xl mt-2 text-forest">Help every urban Indian, from hostel rooms to terraces, choose plants that suit their space and budget, and keep them thriving with honest, on-demand help.</p></div>
      </div>
      <h2 className="mt-12">What we value</h2>
      <ul className="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{[['Honesty', 'We say when we are unsure, and when you need an expert.'], ['Calm', 'Help when you ask. No nagging reminders or pushy popups.'], ['Safety', 'Organic first. Clear warnings on chemicals. Pet-safe options always.'], ['Access', 'Good plants for every budget, starting under ₹200.']].map(([t, d]) => <li key={t} className="card p-5"><h3 className="text-2xl">{t}</h3><p className="text-sm mt-1 text-charcoal/80">{d}</p></li>)}</ul>
      <Team />
      <p className="mt-10 text-sm text-charcoal-500">ROOTED is a university e-commerce project (MKT 502, Group 4). The store is a working demo; products, prices and people shown are samples.</p>
    </Shell>
  );
}

function Contact() {
  const [sent, setSent] = useState(false); const [f, setF] = useState({ name: '', email: '', topic: 'Order', msg: '' }); const [err, setErr] = useState('');
  return (
    <Shell title="Contact us" crumb="Contact" path="/contact" description="Contact ROOTED by form or WhatsApp. We reply within one working day." intro="Real people, usually within one working day.">
      <div className="grid lg:grid-cols-[1fr_340px] gap-8">
        {sent ? <div className="card p-8" role="status"><h2>Thank you, {f.name.split(' ')[0]}.</h2><p className="mt-2">We have your message and will reply to {f.email} within one working day (demo: no email is actually sent).</p></div> : (
          <form className="card p-6 grid sm:grid-cols-2 gap-4" onSubmit={(e) => { e.preventDefault(); if (f.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(f.email) || f.msg.trim().length < 10) return setErr('Please fill in your name, a valid email and a short message.'); setSent(true); }}>
            <div><label className="label" htmlFor="cn">Name</label><input id="cn" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></div>
            <div><label className="label" htmlFor="ce">Email</label><input id="ce" type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="ct">Topic</label><select id="ct" className="input" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>{['Order', 'Damaged plant', 'Trial', 'Gardener booking', 'Partnership', 'Something else'].map((t) => <option key={t}>{t}</option>)}</select></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="cm">Message</label><textarea id="cm" className="input min-h-[140px] py-2" value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} /></div>
            {err && <p className="sm:col-span-2 text-sm text-terra-600" role="alert">{err}</p>}
            <button className="btn-forest sm:col-span-2 sm:w-fit">Send message</button>
          </form>
        )}
        <aside className="space-y-4">
          <a href="https://wa.me/919000000000" target="_blank" rel="noopener noreferrer" className="card p-5 flex gap-3 hover:shadow-lift"><Icon name="whatsapp" className="w-8 h-8 text-forest" /><span><b>WhatsApp us</b><span className="block text-sm text-charcoal-500">+91 90000 00000 (sample) · 9 am to 8 pm</span></span></a>
          <div className="card p-5 flex gap-3"><Icon name="mail" className="w-8 h-8 text-forest" /><span><b>Email</b><span className="block text-sm text-charcoal-500">hello@rooted.example.in</span></span></div>
          <div className="card p-5 flex gap-3"><Icon name="map" className="w-8 h-8 text-forest" /><span><b>Studio</b><span className="block text-sm text-charcoal-500">Hyderabad, Telangana (sample address)</span></span></div>
          <Link to="/faq" className="btn-outline w-full">Read the FAQs</Link>
        </aside>
      </div>
    </Shell>
  );
}

function Faq() {
  const groups = [...new Set(FAQS.map((f) => f.group))];
  return (
    <Shell title="Frequently asked questions" crumb="FAQs" path="/faq" description="Answers about delivery, returns, damaged plants, plant trials, gardener booking, photo privacy, how our AI works and chemical safety."
      jsonLd={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }}>
      <div className="max-w-3xl space-y-8">{groups.map((g) => <section key={g}><h2 className="text-2xl mb-3">{g}</h2><Accordion items={FAQS.filter((f) => f.group === g).map((f) => ({ q: f.q, a: f.a }))} /></section>)}</div>
      <p className="mt-8">Still have a question? <Link to="/contact" className="underline">Contact us</Link> or <Link to="/care" className="underline">ask the Care Assistant</Link>.</p>
    </Shell>
  );
}

const POLICIES: Record<string, { title: string; desc: string; body: { h: string; p: string[] }[] }> = {
  shipping: { title: 'Shipping and delivery', desc: 'Delivery times, charges and how ROOTED packs plants.', body: [
    { h: 'Where we deliver', p: ['We deliver across India. Hyderabad, Bengaluru and Pune orders usually arrive in 1–3 days; other cities take 4–7 days. Some remote pincodes may take longer, and we will tell you at checkout.'] },
    { h: 'Charges', p: ['Delivery is free on orders above ₹999. Below that, a flat ₹79 applies. Express next-day delivery in Hyderabad costs ₹99 extra.'] },
    { h: 'How plants are packed', p: ['Every plant is watered, its soil is covered so it stays in the pot, and it travels upright in a ventilated box with protective packaging. Large plants travel by our own partners in Hyderabad.'] },
    { h: 'Tracking', p: ['You can follow each order from Placed to Delivered in your account. We send one email when it ships and one when it is out for delivery. No push notifications.'] } ] },
  returns: { title: 'Returns and replacements', desc: 'Damaged plant claims, returns of accessories and refunds at ROOTED.', body: [
    { h: 'Healthy-plant guarantee', p: ['If a plant arrives damaged or unhealthy, send us a photo within 48 hours of delivery. We will replace it or refund you, at no cost and with no need to send it back.'] },
    { h: 'Accessories and seeds', p: ['Unused accessories in their original packaging can be returned within 7 days. For hygiene reasons, seeds, opened soil, fertilisers and pest-control products cannot be returned unless they arrived damaged.'] },
    { h: 'Refunds', p: ['Refunds go back to the original payment method within 5–7 working days. Cash-on-delivery refunds are sent by UPI or bank transfer.'] } ] },
  trial: { title: 'Trial policy', desc: 'Full terms of the ROOTED Try at Home plant trial.', body: [
    { h: 'Deposit', p: ['A refundable deposit, usually about 30% of the plant’s price, is paid when you place a trial order. It is shown on each eligible product.'] },
    { h: 'Trial window', p: [`The window (usually 7 days, 10 for some plants) starts on delivery. You can have up to ${MAX_ACTIVE_TRIALS} trial plants at once.`] },
    { h: 'Keeping the plant', p: ['Choose “Keep it” in My Trials at any time during the window and pay the remaining price. The deposit counts towards the total.'] },
    { h: 'Returning the plant', p: ['Choose “Return it” and pick a pickup slot. The plant should be alive and reasonably cared for. Your deposit is refunded within 5–7 working days of pickup. A plant that has clearly been neglected (for example, completely dried out) may have part of the deposit kept.'] },
    { h: 'No decision', p: ['If you do not decide, we show a gentle note in your account, never a popup. If there is still no decision 3 days after the window ends, we email once, and after 7 days the plant is treated as kept.'] } ] },
  privacy: { title: 'Privacy policy', desc: 'How ROOTED handles your data, including room photos and plant photos.', body: [
    { h: 'What we collect', p: ['Your contact and delivery details, your orders, and any photos you choose to upload to the Space Designer, Care Assistant, reviews or community.'] },
    { h: 'Photos', p: ['Room and plant photos are used only to generate your recommendations, designs and care answers. In this demo they never leave your browser. You can delete them any time from Account → Privacy.'] },
    { h: 'Cookies and analytics', p: ['Essential cookies keep your cart and sign-in working. With your consent we use analytics (Google Analytics 4, Meta Pixel) to understand which features help. You can change your choice from the banner.'] },
    { h: 'Your rights', p: ['You can ask for a copy of your data, correct it or delete your account by contacting us. We do not sell personal data.'] } ] },
  terms: { title: 'Terms of use', desc: 'Terms for using the ROOTED website and services.', body: [
    { h: 'About this site', p: ['ROOTED is a university e-commerce demonstration. Products, prices, ratings, stock, gardeners and reviews are sample data, and no real payments are taken.'] },
    { h: 'AI guidance', p: ['Recommendations, designs and care answers are guidance, not a guarantee. AI-generated visualisations are illustrations; real plants may look slightly different. Always follow product labels for chemicals, and contact a vet or doctor in any poisoning emergency.'] },
    { h: 'Services', p: ['Gardener prices shown are estimates and are confirmed on site before extra work begins. You may reschedule or cancel free of charge up to 4 hours before a visit.'] } ] },
};

function Policy({ slug, title, desc, body }: { slug: string; title: string; desc: string; body: { h: string; p: string[] }[] }) {
  const [claim, setClaim] = useState<{ order: string; photo?: string; done?: boolean; err?: string }>({ order: '' });
  return (
    <Shell title={title} crumb={title} path={`/policies/${slug}`} description={desc}>
      <div className="max-w-3xl prose-r">{body.map((b) => <section key={b.h}><h2>{b.h}</h2>{b.p.map((x, i) => <p key={i}>{x}</p>)}</section>)}</div>
      {slug === 'returns' && (
        <section className="max-w-3xl card p-6 mt-6" aria-labelledby="claim-h">
          <h2 id="claim-h" className="text-2xl">Report a damaged plant</h2>
          {claim.done ? <p className="mt-2" role="status">Thank you. Claim received for order {claim.order}. We will reply within 24 hours with a replacement or refund (demo).</p> : (
            <form className="mt-3 grid sm:grid-cols-2 gap-4" onSubmit={(e) => { e.preventDefault(); if (!claim.order.trim() || !claim.photo) return setClaim({ ...claim, err: 'Please enter your order ID and add a photo of the damage.' }); setClaim({ ...claim, done: true }); }}>
              <div><label className="label" htmlFor="oid">Order ID</label><input id="oid" className="input" placeholder="RT-XXXXXX" value={claim.order} onChange={(e) => setClaim({ ...claim, order: e.target.value.toUpperCase() })} /></div>
              <div><label className="label" htmlFor="dph">Photo of the damage</label><input id="dph" type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setClaim({ ...claim, photo: await fileToDataUrl(f, 700, 0.7) }); }} /></div>
              {claim.photo && <img src={claim.photo} alt="Damage photo" className="w-28 h-24 object-cover rounded-lg" />}
              {claim.err && <p className="sm:col-span-2 text-sm text-terra-600" role="alert">{claim.err}</p>}
              <button className="btn-forest sm:col-span-2 sm:w-fit">Submit claim</button>
            </form>
          )}
        </section>
      )}
      <p className="mt-8 text-sm text-charcoal-500">Last updated 1 December 2026 · Sample policy for a demo store.</p>
    </Shell>
  );
}

function Credits() {
  useSeo({ title: 'Photo credits', description: 'Credits and licences for the photos used on ROOTED.', path: '/credits' });
  const rows = Object.entries(PHOTOS).map(([key, c]) => ({ key, c, label: getProduct(key)?.name ?? key.replace(/^space-/, '').replace(/-/g, ' ') })).sort((a, b) => a.label.localeCompare(b.label));
  return (
    <div className="container-r py-8">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Photo credits' }]} />
      <PageHeader title="Photo credits" intro="Product and room photos on this demo site come from Wikimedia Commons and are used under their free licences. Thank you to every photographer below. Seed products show the grown plant, and accessory photos are representative." />
      <div className="card overflow-x-auto mt-6">
        <table className="w-full text-sm">
          <thead className="bg-cream-200/60 text-left"><tr><th className="p-3">Used for</th><th className="p-3">Photo</th><th className="p-3">Author</th><th className="p-3">Licence</th></tr></thead>
          <tbody>{rows.map(({ key, c, label }) => (
            <tr key={key} className="border-t border-cream-300 align-top">
              <td className="p-3">{label}</td>
              <td className="p-3"><a href={c.page} target="_blank" rel="noopener noreferrer" className="underline break-all">{c.title.replace(/^File:/, '')}</a></td>
              <td className="p-3">{c.artist}</td>
              <td className="p-3 whitespace-nowrap">{c.license}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-charcoal-500">Licences: CC BY and CC BY-SA require credit to the author; see each photo's page for full terms. Photos were resized and cropped to fit the site.</p>
    </div>
  );
}
