import { useEffect } from 'react';

const SITE = 'https://rooted.example.in';
export const SITE_URL = SITE;
interface Seo { title: string; description: string; path?: string; image?: string; noindex?: boolean; jsonLd?: object | object[]; type?: string }

function meta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.content = content;
}
/** Sets a unique title, meta description, canonical, Open Graph/Twitter tags, robots and JSON-LD for each page. */
export function useSeo({ title, description, path, image, noindex, jsonLd, type = 'website' }: Seo) {
  const ld = JSON.stringify(jsonLd ?? null);
  useEffect(() => {
    const full = title.includes('ROOTED') ? title : `${title} | ROOTED`;
    document.title = full;
    const url = SITE + (path ?? window.location.hash.replace(/^#/, '') ?? '/');
    meta('name', 'description', description);
    meta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    meta('property', 'og:title', full); meta('property', 'og:description', description); meta('property', 'og:type', type);
    meta('property', 'og:url', url); meta('property', 'og:site_name', 'ROOTED'); meta('property', 'og:image', image ?? SITE + '/og-image.png');
    meta('name', 'twitter:card', 'summary_large_image'); meta('name', 'twitter:title', full); meta('name', 'twitter:description', description);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = url;
    document.querySelectorAll('script[data-seo-ld]').forEach((s) => s.remove());
    const blocks = [ORG, ...(jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [])];
    blocks.forEach((b) => { const s = document.createElement('script'); s.type = 'application/ld+json'; s.dataset.seoLd = '1'; s.textContent = JSON.stringify(b).replace(/</g, '\\u003c'); document.head.appendChild(s); });
  }, [title, description, path, noindex, ld]);
}
export const ORG = { '@context': 'https://schema.org', '@type': 'Organization', name: 'ROOTED', slogan: 'A Little Closer to Nature', url: SITE, logo: SITE + '/logo.svg', sameAs: ['https://instagram.com/rooted', 'https://youtube.com/@rooted', 'https://pinterest.com/rooted'] };
export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: SITE + it.path })),
});
