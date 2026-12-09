import { useState } from 'react';
import { Link } from 'react-router-dom';
import { articles } from '../services/productService';
import { BLOG_CATEGORIES } from '../data/articles';
import { useSeo } from '../hooks/useSeo';
import { artDataUrl } from '../lib/art';
import { PageHeader, Empty } from '../components/ui';

export default function Blog() {
  useSeo({ title: 'Learn · Plant Care Guides and Ideas for India', description: 'Plant care guides, balcony styling ideas, student-room plants, seed sowing calendars and gardening safety, written for Indian homes.', path: '/blog' });
  const [cat, setCat] = useState('All');
  const list = articles.all().filter((a) => a.status !== 'draft' && (cat === 'All' || a.category === cat));
  return (
    <div className="container-r">
      <PageHeader eyebrow="Blog" title="Learn with ROOTED" intro="Honest, practical guides for growing plants in Indian homes, balconies and terraces." />
      <nav aria-label="Blog categories" className="flex gap-2 overflow-x-auto pb-4">{['All', ...BLOG_CATEGORIES].map((c) => <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={cat === c ? 'chip-on shrink-0' : 'chip-off shrink-0'}>{c}</button>)}</nav>
      {list.length === 0 ? <Empty title="No articles here yet" text="We are writing new guides every month." /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{list.map((a, i) => (
          <Link key={a.slug} to={`/blog/${a.slug}`} className={`card overflow-hidden group ${i === 0 && cat === 'All' ? 'sm:col-span-2' : ''}`}>
            <div className={`${i === 0 && cat === 'All' ? 'aspect-[21/9]' : 'aspect-[16/9]'} bg-cream-200 grid place-items-center`}><img src={artDataUrl(a.art, a.slug)} alt="" className="h-full transition-transform group-hover:scale-105" /></div>
            <div className="p-5"><p className="text-xs text-charcoal-500">{a.category} · {a.readMins} min read · {a.author}</p><h2 className="mt-1 text-2xl leading-snug group-hover:underline">{a.title}</h2><p className="text-sm text-charcoal/75 mt-1">{a.excerpt}</p></div>
          </Link>))}</div>
      )}
    </div>
  );
}
