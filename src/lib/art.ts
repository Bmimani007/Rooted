/**
 * Illustrated product art. Every product has an `art` spec; this turns it into a transparent SVG.
 * Used as the default product image, as the graceful fallback when a photo fails to load,
 * and as the cut-outs that the AI Space Designer composites onto a customer's photo.
 */
import type { ArtSpec } from '../types';

const cache = new Map<string, string>();
function rng(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16); const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((x) => x.toString(16).padStart(2, '0')).join('');
};
const LEAF = '#4E7F3E';
const POT = '#C4704A';

function pot(col = POT, o: { w?: number; h?: number; y?: number; ribbed?: boolean; square?: boolean; tall?: boolean; tray?: boolean } = {}) {
  const w = o.w ?? 74, h = o.tall ? 70 : o.h ?? 52, y = o.y ?? 196 - h, cx = 100;
  const top = w / 2, bot = o.square ? w / 2 : w / 2 - 10;
  let s = `<ellipse cx="${cx}" cy="197" rx="${w / 2 + 6}" ry="4" fill="#000" opacity=".12"/>`;
  if (o.tray) return s + `<path d="M${cx - 62} ${y} h124 l-8 ${h} h-108z" fill="${col}"/><rect x="${cx - 66}" y="${y - 4}" width="132" height="7" rx="3" fill="${shade(col, 0.08)}"/>`;
  s += `<path d="M${cx - top} ${y} L${cx + top} ${y} L${cx + bot} ${y + h} L${cx - bot} ${y + h}Z" fill="${col}"/>`;
  s += `<path d="M${cx + top * 0.35} ${y} L${cx + top} ${y} L${cx + bot} ${y + h} L${cx + bot * 0.35} ${y + h}Z" fill="#000" opacity=".08"/>`;
  s += `<rect x="${cx - top - 4}" y="${y - 3}" width="${w + 8}" height="10" rx="3" fill="${shade(col, 0.07)}"/>`;
  if (o.ribbed) for (let i = -2; i <= 2; i++) s += `<line x1="${cx + i * 12}" y1="${y + 9}" x2="${cx + i * 10}" y2="${y + h - 3}" stroke="#000" stroke-opacity=".12" stroke-width="3"/>`;
  s += `<ellipse cx="${cx}" cy="${y + 1}" rx="${top - 2}" ry="3.2" fill="#3B2A1E"/>`;
  return s;
}
const leafPath = (x: number, y: number, len: number, wid: number, ang: number, col: string, vein = true) => {
  const a = (ang * Math.PI) / 180, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
  const nx = -Math.sin(a) * wid, ny = Math.cos(a) * wid, mx = (x + ex) / 2, my = (y + ey) / 2;
  return `<path d="M${x} ${y} Q${mx + nx} ${my + ny} ${ex} ${ey} Q${mx - nx} ${my - ny} ${x} ${y}Z" fill="${col}"/>` + (vein ? `<path d="M${x} ${y} L${ex} ${ey}" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>` : '');
};
const heart = (x: number, y: number, s: number, col: string, rot = 0) =>
  `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 10 C-12 2 -10 -10 0 -5 C10 -10 12 2 0 10Z" fill="${col}"/>`;

function plant(spec: ArtSpec, r: () => number): string {
  const t = spec.type; const leaf = (spec.leaf as string) || LEAF; const dark = shade(leaf, -0.12); const light = shade(leaf, 0.1);
  const potCol = (spec.pot as string) || ['#C4704A', '#F1EDE4', '#A7B89A', '#E8E2D4'][Math.floor(r() * 4)];
  const P = (o = {}) => pot(potCol, o);
  let g = '';
  const base = 146; // soil line for standard pot
  switch (t) {
    case 'snake': {
      const n = 6; for (let i = 0; i < n; i++) { const x = 72 + i * 11 + r() * 4, h = 70 + r() * 50, w = 9 + r() * 4, lean = (i - n / 2) * 3;
        g += `<path d="M${x - w / 2} ${base} Q${x - w + lean} ${base - h * 0.6} ${x + lean} ${base - h} Q${x + w + lean} ${base - h * 0.6} ${x + w / 2} ${base}Z" fill="${i % 2 ? leaf : dark}" stroke="${spec.leaf ? light : '#D9C55A'}" stroke-width="2"/>`;
        g += `<path d="M${x} ${base - 8} q4 -${h / 4} 0 -${h / 2}" stroke="${light}" stroke-width="3" fill="none" opacity=".5"/>`; }
      return g + P();
    }
    case 'zz': {
      for (let i = 0; i < 5; i++) { const sx = 84 + i * 8, ang = -120 + i * 15, len = 80 + r() * 25, a = (ang * Math.PI) / 180;
        const ex = sx + Math.cos(a) * len, ey = base + Math.sin(a) * len; g += `<path d="M${sx} ${base} Q${sx} ${base - len / 2} ${ex} ${ey}" stroke="${dark}" stroke-width="3" fill="none"/>`;
        for (let j = 1; j <= 5; j++) { const tt = j / 6, px = sx + (ex - sx) * tt, py = base + (ey - base) * tt - Math.sin(tt * 3) * 6; g += leafPath(px, py, 16, 6, ang - 50, j % 2 ? leaf : light) + leafPath(px, py, 16, 6, ang + 50, j % 2 ? light : leaf); } }
      return g + P();
    }
    case 'pothos': case 'hanging': {
      const hanging = t === 'hanging';
      const strings = hanging ? `<path d="M100 10 L66 112 M100 10 L134 112 M100 10 L100 112" stroke="#8A6A4A" stroke-width="1.5"/>` : '';
      const py = hanging ? 112 : base; const potS = hanging ? pot(potCol, { y: 110, h: 40, w: 70 }).replace(/<ellipse cx="100" cy="197"[^>]*>/, '') : P();
      for (let i = 0; i < 14; i++) { const x = 70 + r() * 60, y = py - 10 - r() * 32; g += heart(x, y, 1.2 + r() * 0.5, i % 3 ? leaf : light, -30 + r() * 60); }
      const vines = hanging ? 4 : 2;
      for (let v = 0; v < vines; v++) { const sx = v % 2 ? 132 : 68, dir = v % 2 ? 1 : -1, len = 50 + r() * 40; g += `<path d="M${sx} ${py} q${dir * 14} ${len / 2} ${dir * 6} ${len}" stroke="${dark}" stroke-width="2" fill="none"/>`;
        for (let j = 1; j < 6; j++) g += heart(sx + dir * (10 - Math.abs(j - 3) * 2), py + (len * j) / 6, 0.9, j % 2 ? leaf : light, dir * 40); }
      return strings + potS + g;
    }
    case 'monstera': {
      const small = !!spec.small;
      for (let i = 0; i < (small ? 7 : 6); i++) { const ang = -150 + i * (120 / 5) + r() * 10, len = small ? 55 : 70 + r() * 30, a = (ang * Math.PI) / 180;
        const ex = 100 + Math.cos(a) * len, ey = base + Math.sin(a) * len; g += `<path d="M100 ${base} Q${100 + Math.cos(a) * len * 0.4} ${base - len * 0.6} ${ex} ${ey}" stroke="${dark}" stroke-width="3" fill="none"/>`;
        const s = small ? 0.55 : 0.85 + r() * 0.3;
        g += `<g transform="translate(${ex} ${ey}) rotate(${ang + 90}) scale(${s})"><path d="M0 0 C-34 -6 -40 -46 0 -60 C40 -46 34 -6 0 0Z" fill="${i % 2 ? leaf : dark}"/>` +
          [-1, 1].map((d) => [14, 26, 38].map((yy) => `<path d="M${d * 32} -${yy} L${d * 12} -${yy + 4}" stroke="#FBF8F1" stroke-width="4" stroke-linecap="round"/>`).join('')).join('') +
          (small ? '' : `<ellipse cx="-12" cy="-30" rx="3" ry="5" fill="#FBF8F1"/><ellipse cx="12" cy="-34" rx="3" ry="5" fill="#FBF8F1"/>`) + `<path d="M0 0 L0 -58" stroke="${light}" stroke-width="1.5"/></g>`; }
      return g + P();
    }
    case 'peace': case 'anthurium': {
      for (let i = 0; i < 9; i++) { const ang = -165 + i * 18 + r() * 6; g += leafPath(100, base, 60 + r() * 25, 14, ang, i % 2 ? leaf === LEAF ? '#2F5E33' : leaf : dark); }
      const fc = t === 'peace' ? '#FFFFFF' : '#C8283A';
      for (let i = 0; i < 3; i++) { const x = 80 + i * 20, y = 60 + r() * 20; g += `<path d="M${x} ${base} Q${x} ${y + 30} ${x} ${y + 12}" stroke="#5A8A4A" stroke-width="2" fill="none"/>` +
        (t === 'peace' ? `<path d="M${x} ${y + 14} C${x - 12} ${y} ${x - 4} ${y - 18} ${x} ${y - 20} C${x + 4} ${y - 18} ${x + 12} ${y} ${x} ${y + 14}Z" fill="${fc}" stroke="#E6E2D6"/><rect x="${x - 1.5}" y="${y - 8}" width="3" height="14" rx="1.5" fill="#E8D77A"/>` :
          heart(x, y + 4, 1.6, fc, 0) + `<path d="M${x} ${y + 2} l6 -14" stroke="#F2D14E" stroke-width="3" stroke-linecap="round"/>`); }
      return g + P();
    }
    case 'rubber': case 'fiddle': {
      const tall = t === 'fiddle'; const top = tall ? 26 : 50;
      g += `<path d="M100 ${base} C98 ${base - 40} 104 ${top + 40} 100 ${top}" stroke="#6B4E36" stroke-width="5" fill="none"/>`;
      for (let i = 0; i < (tall ? 11 : 8); i++) { const y = top + 6 + i * ((base - top - 20) / (tall ? 11 : 8)), dir = i % 2 ? 1 : -1, len = tall ? 34 : 38;
        g += tall ? `<g transform="translate(${100 + dir * 4} ${y}) rotate(${dir * 60 - 90 + dir * 10})"><path d="M0 0 C-14 -6 -20 -18 -12 -26 C-16 -34 -6 -42 0 -40 C6 -42 16 -34 12 -26 C20 -18 14 -6 0 0Z" fill="${i % 2 ? leaf : dark}"/><path d="M0 0 L0 -38" stroke="${light}" stroke-width="1.2"/></g>`
          : leafPath(100 + dir * 3, y, len, 11, dir > 0 ? -25 - r() * 20 : -155 + r() * 20, i % 2 ? leaf : dark); }
      g += leafPath(100, top + 2, 26, 8, -90, light);
      return g + P({ w: tall ? 80 : 74 });
    }
    case 'calathea': case 'croton': {
      const stripe = (spec.stripe as string) || '#C9D7BD';
      const cols = t === 'croton' ? ['#D9452F', '#F2C14E', '#4E7F3E', '#E0882F', '#8A2F3A'] : [leaf, dark, leaf];
      for (let i = 0; i < 9; i++) { const ang = -160 + i * 17 + r() * 6, len = 48 + r() * 22, a = (ang * Math.PI) / 180, ex = 100 + Math.cos(a) * len, ey = base + Math.sin(a) * len;
        const c = cols[i % cols.length]; g += `<path d="M100 ${base} L${ex} ${ey}" stroke="${shade(c, -0.15)}" stroke-width="2"/>`;
        g += `<g transform="translate(${ex} ${ey}) rotate(${ang + 90})"><ellipse cx="0" cy="-14" rx="${t === 'croton' ? 7 : 11}" ry="${t === 'croton' ? 20 : 17}" fill="${c}"/>` +
          (t === 'croton' ? `<path d="M0 0 L0 -32" stroke="#F2D14E" stroke-width="1.5"/>` : [-1, 1].map((d) => [8, 14, 20].map((yy) => `<path d="M0 -${yy} q${d * 5} -2 ${d * 9} -6" stroke="${stripe}" stroke-width="1.8" fill="none"/>`).join('')).join('') + `<path d="M0 -2 L0 -30" stroke="${stripe}" stroke-width="1.6"/>`) + `</g>`; }
      return g + P();
    }
    case 'palm': case 'ponytail': {
      if (t === 'ponytail') { g += `<path d="M86 ${base} C80 ${base - 30} 94 ${base - 38} 98 ${base - 60} L102 ${base - 60} C106 ${base - 38} 120 ${base - 30} 114 ${base}Z" fill="#8A6A4A"/>`;
        for (let i = 0; i < 18; i++) { const ang = -175 + i * 10; const a = (ang * Math.PI) / 180; g += `<path d="M100 ${base - 60} q${Math.cos(a) * 30} ${Math.sin(a) * 30 - 10} ${Math.cos(a) * 55} ${Math.sin(a) * 20 + 30}" stroke="${i % 2 ? leaf : dark}" stroke-width="2" fill="none"/>`; }
        return g + P(); }
      const fan = !!spec.fan, spiky = !!spec.spiky, small = !!spec.small;
      for (let i = 0; i < (small ? 5 : 7); i++) { const ang = -160 + i * (140 / (small ? 4 : 6)) + r() * 6, len = (small ? 60 : 85) + r() * 20, a = (ang * Math.PI) / 180;
        const ex = 100 + Math.cos(a) * len, ey = base - 10 + Math.sin(a) * len * 0.9; const cx = 100 + Math.cos(a) * len * 0.3, cy = base - len * 0.9;
        g += `<path d="M100 ${base} Q${cx} ${cy} ${ex} ${ey}" stroke="${dark}" stroke-width="2.2" fill="none"/>`;
        if (fan) { g += `<g transform="translate(${ex} ${ey}) rotate(${ang + 90})">` + Array.from({ length: 9 }, (_, k) => leafPath(0, 0, 26, 3, -90 - 60 + k * 15, k % 2 ? leaf : light, false)).join('') + `</g>`; continue; }
        for (let j = 2; j < 12; j++) { const tt = j / 12, px = (1 - tt) * (1 - tt) * 100 + 2 * (1 - tt) * tt * cx + tt * tt * ex, py = (1 - tt) * (1 - tt) * base + 2 * (1 - tt) * tt * cy + tt * tt * ey;
          const l = spiky ? 18 : 22 * (1 - tt * 0.5); g += leafPath(px, py, l, spiky ? 1.5 : 3, ang + 70, j % 2 ? leaf : light, false) + leafPath(px, py, l, spiky ? 1.5 : 3, ang - 70 + 180, j % 2 ? light : leaf, false); } }
      return g + P({ w: small ? 64 : 78 });
    }
    case 'spider': case 'grass': case 'lavender': {
      for (let i = 0; i < 16; i++) { const ang = -170 + i * 10 + r() * 5, len = 50 + r() * 40, a = (ang * Math.PI) / 180; const ex = 100 + Math.cos(a) * len, ey = base + Math.sin(a) * len * (t === 'spider' ? 0.6 : 1) + (t === 'spider' ? 20 : 0);
        g += `<path d="M100 ${base} Q${100 + Math.cos(a) * len * 0.4} ${base - len * 0.7} ${ex} ${ey}" stroke="${t === 'lavender' ? '#7C9A7A' : i % 2 ? leaf : '#6FA05A'}" stroke-width="${t === 'spider' ? 5 : 2.5}" stroke-linecap="round" fill="none"/>`;
        if (t === 'spider') g += `<path d="M100 ${base} Q${100 + Math.cos(a) * len * 0.4} ${base - len * 0.7} ${ex} ${ey}" stroke="#F1EEDC" stroke-width="1.5" fill="none"/>`;
        if (t === 'lavender' && i % 2) for (let k = 0; k < 6; k++) g += `<ellipse cx="${ex - Math.cos(a) * k * 3}" cy="${ey - Math.sin(a) * k * 3}" rx="2.6" ry="3.4" fill="${k % 2 ? '#8E6BBF' : '#A585D6'}"/>`; }
      return g + P();
    }
    case 'fern': {
      for (let i = 0; i < 9; i++) { const ang = -170 + i * 20, len = 60 + r() * 20, a = (ang * Math.PI) / 180; const ex = 100 + Math.cos(a) * len, ey = base + Math.sin(a) * len * 0.8 + 18;
        const cx = 100 + Math.cos(a) * len * 0.5, cy = base - len * 0.7; g += `<path d="M100 ${base} Q${cx} ${cy} ${ex} ${ey}" stroke="${dark}" stroke-width="1.5" fill="none"/>`;
        for (let j = 1; j < 12; j++) { const tt = j / 12, px = (1 - tt) ** 2 * 100 + 2 * (1 - tt) * tt * cx + tt * tt * ex, py = (1 - tt) ** 2 * base + 2 * (1 - tt) * tt * cy + tt * tt * ey;
          g += `<ellipse cx="${px}" cy="${py}" rx="${5 * (1 - tt * 0.6)}" ry="2.2" fill="${j % 2 ? leaf : light}" transform="rotate(${ang + 90} ${px} ${py})"/>`; } }
      return g + P();
    }
    case 'succulent': case 'aloe': {
      if (t === 'aloe') { for (let i = 0; i < 9; i++) { const ang = -165 + i * 18, len = (spec.small ? 34 : 60) + r() * 20; g += leafPath(100, base, len, 7, ang, i % 2 ? leaf : '#7FA05A');
        const a = (ang * Math.PI) / 180; for (let k = 2; k < 6; k++) g += `<circle cx="${100 + Math.cos(a) * len * k / 7}" cy="${base + Math.sin(a) * len * k / 7}" r="1.2" fill="#E8F0D8"/>`; }
        return g + P({ w: spec.small ? 56 : 70 }); }
      const col = spec.leaf && spec.leaf !== LEAF ? (spec.leaf as string) : '#9CC3B8';
      const rose = (cx: number, cy: number, s: number) => { let o = ''; for (let ring = 3; ring >= 0; ring--) for (let i = 0; i < 8; i++) { const ang = i * 45 + ring * 22; o += `<g transform="translate(${cx} ${cy}) rotate(${ang}) scale(${s})"><path d="M0 0 C-7 -6 -6 -${12 + ring * 5} 0 -${16 + ring * 5} C6 -${12 + ring * 5} 7 -6 0 0Z" fill="${shade(col, -0.04 * ring)}" stroke="${shade(col, 0.15)}" stroke-width=".8"/></g>`; } return o; };
      g += rose(100, base - 14, 1.1); return g + P({ w: 70 });
    }
    case 'jade': {
      g += `<path d="M100 ${base} L100 ${base - 40} M100 ${base - 26} L78 ${base - 54} M100 ${base - 36} L124 ${base - 62}" stroke="#7A5A3A" stroke-width="6" stroke-linecap="round"/>`;
      [[78, base - 58], [124, base - 66], [100, base - 46], [88, base - 72], [112, base - 80], [70, base - 40], [130, base - 44]].forEach(([x, y]) => { for (let i = 0; i < 5; i++) g += `<ellipse cx="${x + (r() - 0.5) * 22}" cy="${y + (r() - 0.5) * 16}" rx="7" ry="5" fill="${i % 2 ? '#5F9A4A' : '#78B05A'}" stroke="#C25A4A" stroke-width=".8"/>`; });
      return g + P();
    }
    case 'cactus': {
      if (spec.bloom) { g += `<rect x="90" y="${base - 34}" width="20" height="34" rx="8" fill="#5F9A4A"/><circle cx="100" cy="${base - 46}" r="20" fill="${spec.bloom}"/>` + Array.from({ length: 5 }, (_, i) => `<path d="M${88 + i * 6} ${base - 62} q2 16 0 32" stroke="#000" stroke-opacity=".12" stroke-width="2" fill="none"/>`).join(''); return g + P({ w: 56 }); }
      const arm = (x: number, y: number, w: number, h: number) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="${w / 2}" fill="#5F9A4A"/><path d="M${x} ${y - h + 6} L${x} ${y - 4}" stroke="#3F7A3A" stroke-width="2"/>`;
      g += arm(100, base, 24, 104) + `<path d="M88 ${base - 50} q-16 0 -16 -14 v-14" stroke="#5F9A4A" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M112 ${base - 64} q18 0 18 -14 v-10" stroke="#5F9A4A" stroke-width="13" stroke-linecap="round" fill="none"/>`;
      return g + P({ w: 64 });
    }
    case 'pearls': {
      for (let s = 0; s < 6; s++) { const sx = 72 + s * 11, len = 40 + r() * 55; for (let k = 0; k < len / 6; k++) g += `<circle cx="${sx + Math.sin(k / 2 + s) * 4}" cy="${base - 4 + k * 6}" r="3.6" fill="${spec.leaf || '#7FB06A'}" stroke="${shade((spec.leaf as string) || '#7FB06A', -0.15)}" stroke-width=".8"/>`; }
      for (let i = 0; i < 18; i++) g += `<circle cx="${74 + r() * 52}" cy="${base - 4 - r() * 14}" r="3.6" fill="${spec.leaf || '#7FB06A'}"/>`;
      return P({ w: 72 }) + g;
    }
    case 'herb': case 'flower': {
      const bloom = (spec.bloom as string) || '';
      for (let i = 0; i < 26; i++) { const x = 70 + r() * 60, y = base - 8 - r() * 70; g += leafPath(100 + (x - 100) * 0.2, base, Math.hypot(x - 100, y - base) * 0.2, 2, -90, dark, false); g += leafPath(x, y, 12 + r() * 6, 5, r() * 360, i % 2 ? leaf : light, false); }
      g += `<path d="M100 ${base} L92 ${base - 60} M100 ${base} L110 ${base - 66} M100 ${base} L100 ${base - 76}" stroke="${dark}" stroke-width="2.5"/>`;
      if (t === 'flower') for (let i = 0; i < 7; i++) { const x = 72 + r() * 56, y = base - 30 - r() * 52; for (let k = 0; k < 6; k++) g += `<ellipse cx="${x}" cy="${y - 6}" rx="4" ry="7" fill="${bloom || '#E8604C'}" stroke="${shade(bloom || '#E8604C', -0.12)}" stroke-width=".6" transform="rotate(${k * 60} ${x} ${y})"/>`; g += `<circle cx="${x}" cy="${y}" r="3" fill="#F2C14E"/>`; }
      return g + P({ w: 70 });
    }
    case 'orchid': {
      for (let i = 0; i < 4; i++) g += leafPath(100, base - 2, 34, 11, i % 2 ? -12 - i * 5 : -168 + i * 5, i % 2 ? '#2F5E33' : '#3F7D34');
      g += `<path d="M98 ${base} C94 90 106 50 132 40" stroke="#5A6A3A" stroke-width="2.5" fill="none"/><path d="M98 ${base - 4} L100 130" stroke="#8A6A4A" stroke-width="3"/>`;
      [[104, 76], [114, 58], [126, 46], [96, 96]].forEach(([x, y]) => { for (let k = 0; k < 5; k++) g += `<ellipse cx="${x}" cy="${y - 8}" rx="6" ry="9" fill="#F4E6F0" stroke="#D9A8C8" stroke-width=".8" transform="rotate(${k * 72} ${x} ${y})"/>`; g += `<circle cx="${x}" cy="${y}" r="3.5" fill="#C2307E"/>`; });
      return g + P({ w: 62, pot: 'white' } as never);
    }
    case 'adenium': {
      g += `<path d="M80 ${base} C76 ${base - 26} 92 ${base - 30} 96 ${base - 54} L104 ${base - 54} C108 ${base - 30} 124 ${base - 26} 120 ${base}Z" fill="#9A8A70"/><path d="M98 ${base - 54} L84 ${base - 84} M102 ${base - 54} L118 ${base - 88}" stroke="#9A8A70" stroke-width="6" stroke-linecap="round"/>`;
      [[84, base - 88], [118, base - 92]].forEach(([x, y]) => { for (let i = 0; i < 6; i++) g += leafPath(x, y, 18, 5, -150 + i * 24, leaf); for (let k = 0; k < 5; k++) g += `<ellipse cx="${x}" cy="${y - 14}" rx="5" ry="8" fill="#E25A8A" transform="rotate(${k * 72} ${x} ${y - 6})"/>`; });
      return g + P({ tray: true, h: 26 } as never);
    }
    case 'tree': case 'topiary': case 'bonsai': case 'papaya': case 'banana': {
      if (t === 'bonsai') { g += `<path d="M96 160 C90 140 116 130 104 110 C96 98 80 100 76 86 M104 112 C116 104 126 98 132 84" stroke="#6B4E36" stroke-width="7" fill="none" stroke-linecap="round"/>`;
        [[74, 80, 26], [132, 78, 24], [104, 66, 22]].forEach(([x, y, s]) => { for (let i = 0; i < 9; i++) g += `<circle cx="${x + (r() - 0.5) * s}" cy="${y + (r() - 0.5) * s * 0.5}" r="${s / 3}" fill="${i % 2 ? leaf : light}"/>`; });
        return g + pot('#3F5A6A', { tray: true, h: 26, y: 164 }); }
      if (t === 'banana' || t === 'papaya') { g += `<path d="M100 ${base} L100 ${base - 90}" stroke="${t === 'banana' ? '#7A9A4A' : '#9A8A60'}" stroke-width="9"/>`;
        for (let i = 0; i < 6; i++) { const ang = -170 + i * 32; g += t === 'banana' ? leafPath(100, base - 90, 70, 18, ang, i % 2 ? '#5F9A3A' : '#7FB04A') : `<g transform="translate(100 ${base - 90}) rotate(${ang + 90})">` + Array.from({ length: 5 }, (_, k) => leafPath(0, -30, 22, 6, -90 - 50 + k * 25, k % 2 ? leaf : light, false)).join('') + `<path d="M0 0 L0 -30" stroke="#7A9A4A" stroke-width="2"/></g>`; }
        if (t === 'papaya') for (let k = 0; k < 4; k++) g += `<ellipse cx="${92 + (k % 2) * 16}" cy="${base - 82 + k * 6}" rx="5" ry="8" fill="#9AB04A"/>`;
        return g + P({ w: 84 }); }
      const topi = t === 'topiary';
      g += `<path d="M100 ${base} L100 ${topi ? 80 : 90}" stroke="#6B4E36" stroke-width="${topi ? 5 : 8}"/>`;
      const cy = topi ? 60 : 70, rad = topi ? 34 : 44;
      if (topi) g += `<circle cx="100" cy="${cy}" r="${rad}" fill="${leaf}"/><circle cx="90" cy="${cy - 10}" r="${rad * 0.6}" fill="${light}" opacity=".5"/>`;
      else for (let i = 0; i < 16; i++) g += `<circle cx="${100 + (r() - 0.5) * rad * 1.6}" cy="${cy + (r() - 0.5) * rad}" r="${12 + r() * 8}" fill="${i % 2 ? leaf : light}"/>`;
      if (spec.fruit) for (let i = 0; i < 7; i++) g += `<circle cx="${100 + (r() - 0.5) * rad * 1.4}" cy="${cy + (r() - 0.3) * rad * 0.8}" r="5" fill="${spec.fruit}"/>`;
      if (spec.bloom) for (let i = 0; i < 8; i++) { const x = 100 + (r() - 0.5) * rad * 1.4, y = cy + (r() - 0.5) * rad * 0.8; for (let k = 0; k < 5; k++) g += `<ellipse cx="${x}" cy="${y - 4}" rx="3" ry="5" fill="${spec.bloom}" stroke="#E8C86A" stroke-width=".5" transform="rotate(${k * 72} ${x} ${y})"/>`; }
      return g + P({ w: topi ? 64 : 80 });
    }
    case 'bamboo': {
      g += `<rect x="72" y="120" width="56" height="74" rx="10" fill="#CFE3E6" opacity=".7" stroke="#A9C8CC"/>`;
      [[86, 40], [100, 26], [114, 50]].forEach(([x, top]) => { g += `<rect x="${x - 4}" y="${top}" width="8" height="${180 - top}" rx="3" fill="#7FAE4A"/>`; for (let y = top + 24; y < 175; y += 26) g += `<rect x="${x - 5}" y="${y}" width="10" height="3" rx="1.5" fill="#5F8A3A"/>`; g += leafPath(x, top + 6, 26, 6, -40, leaf) + leafPath(x, top + 10, 24, 6, -140, light); });
      return g + `<path d="M74 160 h52" stroke="#8FC0C8" stroke-width="2"/>`;
    }
    default: return P() + leafPath(100, base, 60, 16, -90, leaf);
  }
}

function accessory(spec: ArtSpec, r: () => number): string {
  const t = spec.type;
  switch (t) {
    case 'pot': if (spec.trio) return `<g transform="translate(-36 26) scale(.7)">${pot(spec.pot as string)}</g><g transform="translate(64 34) scale(.6)">${pot(spec.pot as string)}</g><g transform="translate(12 10) scale(.85)">${pot(spec.pot as string)}</g>`;
      return pot(spec.pot as string, { w: spec.wide ? 150 : 96, h: 74, ribbed: !!spec.ribbed, square: !!spec.square, tall: !!spec.tall }) + (spec.selfwater ? `<rect x="58" y="176" width="84" height="12" rx="3" fill="#000" opacity=".1"/><rect x="128" y="150" width="8" height="18" rx="2" fill="#7FB6C2"/>` : '');
    case 'saucer': return `<ellipse cx="100" cy="150" rx="74" ry="20" fill="${shade(spec.pot as string, -0.08)}"/><ellipse cx="100" cy="144" rx="70" ry="16" fill="${spec.pot}"/><ellipse cx="100" cy="144" rx="58" ry="11" fill="${shade(spec.pot as string, -0.05)}"/>`;
    case 'hanger': return `<path d="M100 14 L62 120 M100 14 L138 120 M100 14 L92 120 M100 14 L108 120" stroke="#D9CBA8" stroke-width="3"/><circle cx="100" cy="14" r="7" fill="none" stroke="#C9A86A" stroke-width="3"/>` + [60, 80, 100].map((y) => `<path d="M${100 - (y - 14) * 0.33} ${y} q${(y - 14) * 0.33} 10 ${(y - 14) * 0.66} 0" stroke="#D9CBA8" stroke-width="2" fill="none"/>`).join('') + (spec.pot ? `<path d="M58 120 h84 l-10 44 h-64z" fill="${spec.pot}"/><path d="M58 120 h84" stroke="#5A3A20" stroke-width="3"/>` : pot('#F1EDE4', { y: 118, h: 46, w: 76 }).replace(/<ellipse cx="100" cy="197"[^>]*>/, ''));
    case 'turf': return `<path d="M16 150 L184 150 L170 178 L30 178Z" fill="#4F9A3A"/><path d="M184 150 C200 150 200 178 170 178" fill="#3F7A2E"/>` + Array.from({ length: 70 }, () => { const x = 20 + r() * 160, y = 150 + r() * 24; return `<path d="M${x} ${y} l${(r() - 0.5) * 4} -${spec.dense ? 12 : 7}" stroke="${r() > 0.5 ? '#6FBF4A' : '#3F8A2E'}" stroke-width="1.5"/>`; }).join('');
    case 'bag': { const c = spec.label as string;
      if (spec.block) return `<path d="M50 96 L140 84 L160 104 L160 160 L70 172 L50 152Z" fill="#8A5A3B"/><path d="M50 96 L140 84 L160 104 L70 116Z" fill="#A87A55"/><path d="M70 116 L70 172" stroke="#6B4228" stroke-width="2"/>` + Array.from({ length: 30 }, () => `<circle cx="${60 + r() * 95}" cy="${110 + r() * 55}" r="1.2" fill="#5A3A22"/>`).join('');
      return `<ellipse cx="100" cy="190" rx="56" ry="5" fill="#000" opacity=".12"/><path d="M52 60 Q50 54 58 52 L142 52 Q150 54 148 60 L154 182 Q100 192 46 182Z" fill="#EDE6D6"/><path d="M58 52 L142 52 L140 66 L60 66Z" fill="${shade(c, -0.1)}"/><rect x="62" y="92" width="76" height="62" rx="6" fill="${c}"/>` +
        `<path d="M78 136 q22 -36 44 0" stroke="#FBF8F1" stroke-width="3" fill="none"/><path d="M100 136 v-26" stroke="#FBF8F1" stroke-width="3"/><path d="M100 118 q12 -12 18 -2 q-10 8 -18 2z" fill="#FBF8F1"/>` + (spec.chem ? `<path d="M122 160 l10 -18 l10 18z" fill="#F2C14E" stroke="#2B2B2B" stroke-width="1.5"/><text x="132" y="158" font-size="10" text-anchor="middle" font-family="sans-serif" font-weight="700" fill="#2B2B2B">!</text>` : ''); }
    case 'bottle': return `<ellipse cx="100" cy="190" rx="34" ry="4" fill="#000" opacity=".12"/><rect x="88" y="34" width="24" height="18" rx="3" fill="${spec.spray ? '#2B2B2B' : '#E9E4D6'}"/>` + (spec.spray ? `<path d="M112 38 h22 v6 h-22z" fill="#2B2B2B"/><path d="M96 34 v-10 h18 v6" stroke="#2B2B2B" stroke-width="4" fill="none"/>` : '') + `<path d="M84 52 h32 l10 22 v110 q0 6 -6 6 h-40 q-6 0 -6 -6 v-110z" fill="${spec.col}"/><rect x="80" y="98" width="40" height="52" rx="4" fill="#FBF8F1"/><path d="M90 136 q10 -24 20 0" stroke="${spec.col}" stroke-width="3" fill="none"/>` + (spec.chem ? `<path d="M90 130 l10 -18 l10 18z" fill="#F2C14E" stroke="#2B2B2B" stroke-width="1.5"/><text x="100" y="128" font-size="10" text-anchor="middle" font-family="sans-serif" font-weight="700" fill="#2B2B2B">!</text>` : '');
    case 'net': return `<g stroke="${spec.col}" stroke-width="2.4" fill="none"><rect x="30" y="40" width="140" height="130" rx="4" stroke-width="5"/>` + Array.from({ length: 13 }, (_, i) => `<path d="M${30 + i * 11.6} 40 L${30 + i * 11.6} 170"/><path d="M30 ${40 + i * 10.8} L170 ${40 + i * 10.8}"/>`).join('') + `</g>`;
    case 'stones': { let s = `<ellipse cx="100" cy="176" rx="80" ry="12" fill="#000" opacity=".08"/>`; for (let i = 0; i < 46; i++) { const x = 30 + r() * 140, y = 120 + r() * 56 - Math.abs(x - 100) * 0.2; const c = spec.mixed ? ['#A89A86', '#8A7E6E', '#C9BEAE', '#6E655A'][i % 4] : (spec.col as string); s += `<ellipse cx="${x}" cy="${y}" rx="${7 + r() * 5}" ry="${5 + r() * 3}" fill="${c}" stroke="${shade(c, -0.28)}" stroke-width=".8" opacity="${spec.glass ? 0.8 : 1}"/>` + (spec.glass ? `<ellipse cx="${x - 2}" cy="${y - 2}" rx="2" ry="1.4" fill="#fff" opacity=".7"/>` : ''); } return s; }
    case 'tool': { const k = spec.tool;
      if (k === 'shears') return `<g transform="rotate(-30 100 100)"><path d="M100 30 L92 104 L108 104Z" fill="#B8BEC4"/><path d="M100 30 L104 104 L114 100Z" fill="#9AA2A8"/><circle cx="100" cy="106" r="5" fill="#555"/><path d="M96 110 Q70 150 80 172 Q92 176 98 116" fill="#C4704A"/><path d="M104 110 Q132 150 122 172 Q110 176 102 116" fill="#2F4A2A"/></g>`;
      if (k === 'trowel' || k === 'fork') return `<g transform="rotate(-35 100 100)"><rect x="94" y="120" width="12" height="62" rx="5" fill="#B07A4A"/><rect x="96" y="104" width="8" height="18" fill="#9AA2A8"/>` + (k === 'trowel' ? `<path d="M100 20 C76 40 80 96 100 106 C120 96 124 40 100 20Z" fill="#B8BEC4"/>` : `<path d="M84 104 h32 v-8 h-32z" fill="#9AA2A8"/>` + [86, 96, 106, 114].map((x) => `<rect x="${x - 2}" y="34" width="4" height="64" rx="2" fill="#B8BEC4"/>`).join('')) + `</g>`;
      if (k === 'can') return `<ellipse cx="96" cy="184" rx="50" ry="5" fill="#000" opacity=".12"/><path d="M56 80 h80 v94 q0 8 -8 8 h-64 q-8 0 -8 -8z" fill="#A7B89A"/><path d="M136 110 L180 62" stroke="#A7B89A" stroke-width="10" stroke-linecap="round"/><ellipse cx="182" cy="60" rx="8" ry="5" fill="#8A9A80"/><path d="M70 80 Q96 30 122 80" stroke="#8A9A80" stroke-width="8" fill="none"/>`;
      if (k === 'spray') return accessory({ type: 'bottle', col: '#7FB6C2', spray: true }, r);
      if (k === 'gloves') return `<path d="M60 170 L60 100 Q60 90 66 90 L66 60 Q72 52 78 60 L78 88 L80 50 Q86 42 92 50 L92 88 L94 54 Q100 46 106 54 L106 92 L110 70 Q116 64 120 72 L118 120 Q112 150 100 170Z" fill="#A7B89A" stroke="#6F8460"/><rect x="58" y="160" width="46" height="18" rx="3" fill="#C4704A"/><g transform="translate(40 0)" opacity=".85"><path d="M60 170 L60 100 Q60 90 66 90 L66 60 Q72 52 78 60 L78 88 L80 50 Q86 42 92 50 L92 88 L94 54 Q100 46 106 54 L106 92 L110 70 Q116 64 120 72 L118 120 Q112 150 100 170Z" fill="#B9C7AE" stroke="#6F8460"/></g>`;
      return `<rect x="30" y="70" width="140" height="104" rx="10" fill="#2F4A2A"/><rect x="38" y="78" width="124" height="88" rx="6" fill="#FBF8F1"/>` + [[60, 'trowel'], [86, 'fork'], [114, 'shears'], [140, 'trowel']].map(([x, k2]) => `<g transform="translate(${(x as number) - 100} 10) scale(.5) translate(100 60)">${accessory({ type: 'tool', tool: k2 as string }, r)}</g>`).join(''); }
    case 'stand': { const c = spec.col as string;
      if (spec.wall) return `<rect x="40" y="30" width="6" height="150" fill="#DDD"/>` + [60, 130].map((y) => `<path d="M46 ${y} h60" stroke="${c}" stroke-width="4"/><ellipse cx="110" cy="${y + 4}" rx="34" ry="8" fill="none" stroke="${c}" stroke-width="4"/><path d="M80 ${y + 4} L92 ${y + 40} M140 ${y + 4} L128 ${y + 40}" stroke="${c}" stroke-width="3"/>`).join('');
      if (spec.rail) return `<rect x="20" y="70" width="160" height="10" fill="#9A9A96"/><rect x="20" y="70" width="8" height="120" fill="#9A9A96"/><rect x="172" y="70" width="8" height="120" fill="#9A9A96"/><path d="M60 66 q0 -14 12 -14 q12 0 12 14 v30" stroke="${c}" stroke-width="5" fill="none"/><ellipse cx="96" cy="100" rx="40" ry="8" fill="none" stroke="${c}" stroke-width="5"/>`;
      if (spec.tiered) return `<g stroke="${c}" stroke-width="5" fill="none"><path d="M40 190 L70 30 M160 190 L130 30"/><path d="M48 150 h104 M58 100 h84 M66 56 h68"/></g>` + [[100, 144, 'pot'], [100, 94, 'pot'], [100, 50, 'pot']].map(([x, y], i) => `<ellipse cx="${x}" cy="${(y as number) + 4}" rx="${44 - i * 8}" ry="5" fill="${c}" opacity=".9"/>`).join('');
      return `<g stroke="${c}" stroke-width="5" fill="none"><ellipse cx="100" cy="90" rx="44" ry="9"/><path d="M60 92 L44 190 M140 92 L156 190 M100 99 L100 190"/></g>`; }
    case 'decor': { const k = spec.kind;
      if (k === 'lights') { let s = `<path d="M10 40 Q60 90 100 60 T190 50" stroke="#B08A4A" stroke-width="1.5" fill="none"/><path d="M10 110 Q60 160 100 120 T190 120" stroke="#B08A4A" stroke-width="1.5" fill="none"/>`; for (let i = 0; i < 14; i++) { const x = 14 + i * 13, y1 = 40 + Math.sin(i / 2.2) * 20 + 10, y2 = 116 + Math.sin(i / 2) * 22; s += `<circle cx="${x}" cy="${y1}" r="7" fill="#F9D77A" opacity=".35"/><circle cx="${x}" cy="${y1}" r="3" fill="#FFE9A8"/><circle cx="${x + 6}" cy="${y2}" r="7" fill="#F9D77A" opacity=".35"/><circle cx="${x + 6}" cy="${y2}" r="3" fill="#FFE9A8"/>`; } return s; }
      if (k === 'solar') return [50, 90, 130, 170].map((x, i) => `<rect x="${x - 3}" y="${100 + (i % 2) * 8}" width="6" height="80" fill="#2B2B2B"/><path d="M${x - 14} ${100 + (i % 2) * 8} h28 l-6 -22 h-16z" fill="#3A3A38"/><ellipse cx="${x}" cy="${96 + (i % 2) * 8}" rx="12" ry="10" fill="#FFE9A8" opacity=".6"/><rect x="${x - 10}" y="${74 + (i % 2) * 8}" width="20" height="5" fill="#2E4A6A"/>`).join('');
      if (k === 'statue') return `<ellipse cx="100" cy="186" rx="56" ry="6" fill="#000" opacity=".12"/><path d="M48 184 Q50 150 70 140 Q60 120 76 104 L124 104 Q140 120 130 140 Q150 150 152 184Z" fill="#B8AE9C"/><circle cx="100" cy="80" r="26" fill="#C9BFAE"/><path d="M80 66 q20 -26 40 0" fill="#A89E8C"/><circle cx="100" cy="50" r="7" fill="#A89E8C"/><path d="M90 84 q4 3 8 0 M102 84 q4 3 8 0" stroke="#7A7060" stroke-width="2" fill="none"/><path d="M76 156 q24 14 48 0" stroke="#A89E8C" stroke-width="4" fill="none"/>`;
      if (k === 'fountain') return `<ellipse cx="100" cy="184" rx="70" ry="10" fill="#8A8478"/><ellipse cx="100" cy="176" rx="66" ry="12" fill="#A9A292"/><ellipse cx="100" cy="174" rx="56" ry="8" fill="#7FB6C2"/><rect x="92" y="96" width="16" height="78" fill="#A9A292"/><ellipse cx="100" cy="100" rx="36" ry="8" fill="#A9A292"/><ellipse cx="100" cy="98" rx="30" ry="5" fill="#7FB6C2"/><path d="M100 96 q-4 -30 0 -40 q4 10 0 40 M70 100 q-10 30 -6 70 M130 100 q10 30 6 70" stroke="#A9D5DC" stroke-width="2" fill="none"/>`;
      if (k === 'feeder') return `<path d="M100 10 V50" stroke="#8A6A4A" stroke-width="2"/><path d="M50 60 L100 36 L150 60Z" fill="#6B4E36"/><rect x="62" y="60" width="76" height="70" fill="#C9A86A" opacity=".4" stroke="#8A6A4A" stroke-width="3"/><rect x="66" y="96" width="68" height="34" fill="#D9B47A"/><rect x="50" y="130" width="100" height="8" rx="2" fill="#6B4E36"/><circle cx="140" cy="122" r="8" fill="#7FA0C2"/><path d="M146 122 l8 2 -8 2z" fill="#E0882F"/>`;
      if (k === 'chime') return `<path d="M100 10 V40" stroke="#8A6A4A" stroke-width="2"/><ellipse cx="100" cy="44" rx="40" ry="8" fill="#C9A44C"/>` + [-30, -15, 0, 15, 30].map((dx, i) => `<path d="M${100 + dx} 46 v${10 + i * 2}" stroke="#8A6A4A"/><rect x="${96 + dx}" y="${56 + i * 2}" width="8" height="${70 + (i % 3) * 18}" rx="4" fill="#D4AF5A" stroke="#A8852C"/>`).join('') + `<circle cx="100" cy="150" r="6" fill="#A8852C"/>`;
      if (k === 'trap') return [0, 1, 2].map((i) => `<rect x="${44 + i * 22}" y="${50 + i * 14}" width="70" height="100" rx="4" fill="#F2D14E" stroke="#D9B43A" transform="rotate(${-8 + i * 8} ${80 + i * 22} ${100 + i * 14})"/>`).join('');
      return ''; }
    case 'packet': { const c = (spec.col as string) || '#4F8A3A';
      return `<ellipse cx="100" cy="190" rx="52" ry="5" fill="#000" opacity=".12"/><path d="M52 34 h96 l4 152 h-104z" fill="#FBF8F1" stroke="#E2DACB"/><path d="M52 34 h96 v18 h-96z" fill="#2F4A2A"/><text x="100" y="47" font-size="10" text-anchor="middle" font-family="Georgia,serif" fill="#FBF8F1">Rooted.</text><circle cx="100" cy="106" r="38" fill="${shade(c, 0.32)}"/>` +
        Array.from({ length: 6 }, (_, k) => `<ellipse cx="100" cy="90" rx="9" ry="16" fill="${c}" transform="rotate(${k * 60} 100 106)"/>`).join('') + `<circle cx="100" cy="106" r="10" fill="${shade(c, -0.2)}"/><rect x="66" y="156" width="68" height="6" rx="3" fill="#E2DACB"/><rect x="76" y="168" width="48" height="5" rx="2.5" fill="#E2DACB"/>`; }
    case 'kit': return `<ellipse cx="100" cy="190" rx="80" ry="6" fill="#000" opacity=".12"/><path d="M24 110 L176 110 L168 186 L32 186Z" fill="#D9C2A0"/><path d="M24 110 L176 110 L160 96 L40 96Z" fill="#E9D7B8"/><rect x="74" y="140" width="52" height="22" rx="3" fill="#2F4A2A"/><text x="100" y="155" font-size="11" text-anchor="middle" font-family="Georgia,serif" fill="#FBF8F1">Rooted.</text>` +
      `<g transform="translate(-36 -38) scale(.72)">${plant({ type: 'snake' }, r)}</g><g transform="translate(36 -30) scale(.68)">${plant({ type: 'pothos', pot: '#F1EDE4' }, r)}</g><g transform="translate(2 -50) scale(.6)">${plant({ type: 'palm', small: true, pot: '#A7B89A' }, r)}</g>`;
  }
  return '';
}

const ACCESSORY = new Set(['pot', 'saucer', 'hanger', 'turf', 'bag', 'net', 'bottle', 'stones', 'tool', 'stand', 'decor', 'packet', 'kit']);
export function artSvg(spec: ArtSpec, seed = '', opts: { bg?: string | false } = {}): string {
  const key = JSON.stringify(spec) + seed + JSON.stringify(opts);
  const hit = cache.get(key); if (hit) return hit;
  const r = rng(seed || JSON.stringify(spec));
  const body = ACCESSORY.has(spec.type) ? accessory(spec, r) : plant(spec, r);
  const bg = opts.bg ? `<rect width="200" height="200" fill="${opts.bg}"/><circle cx="160" cy="40" r="60" fill="#fff" opacity=".25"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${bg}${body}</svg>`;
  cache.set(key, svg);
  return svg;
}
const artCache = new Map<string, string>();
/** Memoised: the same product art is drawn once per session instead of on every render. */
export const artDataUrl = (spec: ArtSpec, seed = '', opts: { bg?: string | false } = {}) => {
  const k = JSON.stringify([spec, seed, opts.bg ?? null]);
  let v = artCache.get(k);
  if (!v) { v = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artSvg(spec, seed, opts)); if (artCache.size > 600) artCache.clear(); artCache.set(k, v); }
  return v;
};
const BG = ['#EEF2EC', '#F3EDE0', '#E4EADF', '#F8ECE5', '#EAE6DA'];
export const artBg = (seed: string) => BG[Math.abs([...seed].reduce((a, c) => a + c.charCodeAt(0), 0)) % BG.length];
