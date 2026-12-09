import { Link } from 'react-router-dom';
import { useSeo } from '../hooks/useSeo';
import { artDataUrl } from '../lib/art';
import { Logo } from '../components/ui';

export default function NotFound() {
  useSeo({ title: 'Page not found', description: 'This page could not be found.', noindex: true });
  return (
    <div className="container-r py-16 text-center max-w-xl">
      <Logo className="h-16 mx-auto mb-8" />
      <img src={artDataUrl({ type: 'cactus' }, '404')} alt="A small cactus in a pot" className="w-40 mx-auto" />
      <h1 className="mt-4">This page has wandered off</h1>
      <p className="mt-3 text-charcoal/80">The link may be old, or the plant may have found a new home. Let’s get you back on the path.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/" className="btn-forest">Go home</Link><Link to="/shop/plants" className="btn-outline">Shop plants</Link><Link to="/care" className="btn-outline">Ask the Care Assistant</Link></div>
    </div>
  );
}
