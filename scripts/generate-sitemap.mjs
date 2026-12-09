// Writes sitemap.xml and robots.txt into dist/ after `vite build` (clean-URL build).
// Set SITE_URL to your real domain: SITE_URL=https://rooted.in npm run build
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
const SITE = (process.env.SITE_URL || 'https://rooted.example.in').replace(/\/$/, '');
const products = JSON.parse(readFileSync(new URL('../src/data/products.seed.json', import.meta.url)));
const articles = [...readFileSync(new URL('../src/data/articles.ts', import.meta.url), 'utf8').matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);
const manuals = [...readFileSync(new URL('../src/data/care.ts', import.meta.url), 'utf8').matchAll(/^\s*m\('([^']+)'/gm)].map((m) => m[1]);
const fam = { plant: 'plants', accessory: 'accessories', seed: 'seeds' };
const path = (p) => (p.family === 'bundle' ? `/shop/bundles/${p.slug}` : `/shop/${fam[p.family]}/${p.category}/${p.slug}`);
const cats = [...new Set(products.filter((p) => p.family !== 'bundle').map((p) => `/shop/${fam[p.family]}/${p.category}`))];
const statics = ['/', '/shop', '/shop/plants', '/shop/accessories', '/shop/seeds', '/shop/bundles', '/shop/gifts', '/design-my-space', '/care', '/services', '/services/book-a-gardener', '/trial', '/community', '/blog', '/about', '/contact', '/faq', '/policies/shipping', '/policies/returns', '/policies/trial', '/policies/privacy', '/policies/terms'];
const urls = [...statics, ...cats, ...products.filter((p) => p.status === 'published').map(path), ...articles.map((s) => `/blog/${s}`), ...manuals.map((s) => `/care/manuals/${s}`)];
const today = new Date().toISOString().slice(0, 10);
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(urls)].map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`;
const robots = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /cart\nDisallow: /checkout\nDisallow: /order/\n\nSitemap: ${SITE}/sitemap.xml\n`;
if (!existsSync('dist')) mkdirSync('dist');
writeFileSync('dist/sitemap.xml', xml);
writeFileSync('dist/robots.txt', robots);
console.log(`sitemap.xml: ${new Set(urls).size} URLs, robots.txt written (${SITE})`);
