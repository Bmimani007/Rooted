import { Link } from 'react-router-dom';
import { getAllProducts, getProduct, productPath, effectivePrice } from '../services/productService';
import { useSeo, breadcrumbLd } from '../hooks/useSeo';
import { useStore } from '../context/Store';
import { Breadcrumbs, PageHeader, ProductImage, inr, Reveal } from '../components/ui';

export default function Bundles() {
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, { name: 'Bundles and kits', path: '/shop/bundles' }];
  useSeo({ title: 'Plant Bundles and Starter Kits', description: 'Ready-made plant kits for hostels, desks, balconies, kitchens and new homes. Everything you need in one box, for less.', path: '/shop/bundles', jsonLd: breadcrumbLd(crumbs) });
  const { addToCart } = useStore();
  const kits = getAllProducts().filter((p) => p.family === 'bundle');
  return (
    <div className="container-r">
      <Breadcrumbs items={crumbs} />
      <PageHeader title="Bundles and kits" intro="Plants, pots, soil and tools that work together, picked for a specific space or person. Each kit costs less than buying the items separately." />
      <div className="grid md:grid-cols-2 gap-6">
        {kits.map((k) => { const save = (k.bundle?.compareAt ?? 0) - k.price; return (
          <Reveal key={k.id}><article className="card overflow-hidden grid sm:grid-cols-[220px_1fr] h-full">
            <Link to={productPath(k)}><ProductImage product={k} className="h-full min-h-[200px]" /></Link>
            <div className="p-5 flex flex-col">
              <h2 className="text-3xl"><Link to={productPath(k)} className="hover:underline">{k.name}</Link></h2>
              <p className="text-sm text-charcoal-500 mt-1">For: {k.bundle?.audience}</p>
              <ul className="mt-3 text-sm space-y-1">{k.bundle?.items.map((it) => { const x = getProduct(it.productId); return x && <li key={it.productId} className="flex justify-between gap-2"><span>{it.qty} × {x.name}</span><span className="text-charcoal-500 whitespace-nowrap">{inr(effectivePrice(x))}</span></li>; })}</ul>
              <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-3">
                <p><span className="text-2xl font-semibold">{inr(k.price)}</span> <span className="text-sm line-through text-charcoal-500">{inr(k.bundle?.compareAt ?? 0)}</span> <span className="badge bg-terra-50 text-terra-600 ml-1">Save {inr(save)}</span></p>
                <button className="btn-primary" onClick={() => addToCart(k.id)}>Add kit to cart</button>
              </div>
            </div>
          </article></Reveal>); })}
      </div>
    </div>
  );
}
