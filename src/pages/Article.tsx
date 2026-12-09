import { Link, useParams } from 'react-router-dom';
import { articles, getProduct } from '../services/productService';
import { useSeo, breadcrumbLd, SITE_URL } from '../hooks/useSeo';
import { useStore } from '../context/Store';
import { slugify } from '../services/productService';
import { artDataUrl } from '../lib/art';
import { Breadcrumbs, ProductCard } from '../components/ui';
import NotFound from './NotFound';

export default function Article() {
  const { slug } = useParams(); const a = slug ? articles.get(slug) : undefined;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }, { name: a?.title ?? 'Article', path: `/blog/${slug}` }];
  useSeo({ title: a?.title ?? 'Article', description: a?.excerpt ?? '', path: `/blog/${slug}`, type: 'article',
    jsonLd: a ? [breadcrumbLd(crumbs), { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.excerpt, author: { '@type': 'Person', name: a.author }, datePublished: a.date, publisher: { '@type': 'Organization', name: 'ROOTED' }, mainEntityOfPage: SITE_URL + `/blog/${a.slug}` }] : undefined });
  const { setCareOpen } = useStore();
  if (!a || a.status === 'draft') return <NotFound />;
  const related = a.relatedProducts.map((s) => getProduct(s)).filter((p) => p && p.status === 'published');
  const more = articles.all().filter((x) => x.slug !== a.slug && x.status !== 'draft').slice(0, 3);
  return (
    <div className="container-r">
      <Breadcrumbs items={crumbs} />
      <article className="grid lg:grid-cols-[1fr_260px] gap-10">
        <div className="max-w-3xl">
          <p className="eyebrow">{a.category}</p>
          <h1 className="mt-2">{a.title}</h1>
          <p className="mt-3 text-sm text-charcoal-500">By {a.author} · {new Date(a.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · {a.readMins} min read</p>
          <div className="mt-6 rounded-2xl bg-sage-100 aspect-[16/8] grid place-items-center"><img src={artDataUrl(a.art, a.slug)} alt={`Illustration for ${a.title}`} className="h-full" /></div>
          <p className="mt-6 text-xl font-serif text-forest">{a.excerpt}</p>
          <div className="prose-r">{a.sections.map((s) => <section key={s.heading}><h2 id={slugify(s.heading)} className="scroll-mt-28">{s.heading}</h2>{s.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</section>)}</div>
          <div className="mt-8 rounded-2xl bg-forest text-cream p-6 flex flex-wrap items-center justify-between gap-4"><div><p className="font-serif text-2xl">Still unsure about your plant?</p><p className="text-cream/80 text-sm">Ask the Care Assistant. Upload a photo or describe what you see.</p></div><button className="btn-primary" onClick={() => setCareOpen(true)}>Ask the Care Assistant</button></div>
          {related.length > 0 && <section className="mt-10"><h2>Products in this article</h2><div className="mt-5 grid grid-cols-2 md:grid-cols-3 gap-4">{related.slice(0, 3).map((p) => <ProductCard key={p!.id} p={p!} compact />)}</div></section>}
        </div>
        <aside className="hidden lg:block"><div className="sticky top-28"><p className="font-serif text-xl text-forest">On this page</p><ol className="mt-2 space-y-2 text-sm border-l-2 border-sage pl-3">{a.sections.map((s) => <li key={s.heading}><a href={`#${slugify(s.heading)}`} onClick={(e) => { e.preventDefault(); document.getElementById(slugify(s.heading))?.scrollIntoView({ behavior: 'smooth' }); }} className="hover:text-forest hover:underline">{s.heading}</a></li>)}</ol>
          <p className="font-serif text-xl text-forest mt-8">Keep reading</p><ul className="mt-2 space-y-2 text-sm">{more.map((m) => <li key={m.slug}><Link to={`/blog/${m.slug}`} className="underline">{m.title}</Link></li>)}</ul></div></aside>
      </article>
      <details className="lg:hidden mt-6 card p-4"><summary className="font-medium">Contents</summary><ol className="mt-2 space-y-1 text-sm">{a.sections.map((s) => <li key={s.heading}><button className="underline" onClick={() => document.getElementById(slugify(s.heading))?.scrollIntoView({ behavior: 'smooth' })}>{s.heading}</button></li>)}</ol></details>
    </div>
  );
}
