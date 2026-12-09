// Illustrated room backdrops (800×600) used for the hero and when a customer skips the photo in the Space Designer.
const wrap = (b: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">${b}</svg>`;
const windowEl = (x: number, y: number, w: number, h: number, sky = '#DCEBF0') =>
  `<rect x="${x - 8}" y="${y - 8}" width="${w + 16}" height="${h + 16}" rx="6" fill="#FFFFFF"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sky}"/>` +
  `<path d="M${x} ${y + h * 0.75} q${w * 0.25} -40 ${w * 0.5} -10 t${w * 0.5} -20 V${y + h} H${x}z" fill="#B9D3B0"/>` +
  `<rect x="${x + w / 2 - 4}" y="${y}" width="8" height="${h}" fill="#FFFFFF"/><rect x="${x}" y="${y + h / 2 - 4}" width="${w}" height="8" fill="#FFFFFF"/>` +
  `<path d="M${x + w} ${y + h + 8} L${x + w + 160} 600 L${x - 60} 600 L${x} ${y + h + 8}Z" fill="#FFF6DC" opacity=".35"/>`;

export function roomSvg(area: string): string {
  switch (area) {
    case 'balcony': case 'terrace': case 'garden':
      return wrap(`<rect width="800" height="600" fill="#CFE4EC"/><circle cx="640" cy="110" r="50" fill="#FFE9A8"/><path d="M0 300 q120 -60 260 -20 t300 -30 t240 10 V420 H0z" fill="#A9C79E"/><rect x="40" y="170" width="90" height="250" fill="#E6DCCB"/><rect x="150" y="210" width="70" height="210" fill="#D9CDB8"/><rect x="620" y="190" width="120" height="230" fill="#E1D5C2"/>` +
        `<rect y="420" width="800" height="180" fill="${area === 'garden' ? '#7FAE5A' : '#C9B79C'}"/>` + (area === 'garden' ? '' : Array.from({ length: 10 }, (_, i) => `<path d="M${i * 80} 420 L${i * 80 - 40} 600" stroke="#B8A585" stroke-width="2"/>`).join('')) +
        (area === 'balcony' ? `<rect x="0" y="330" width="800" height="10" fill="#4A4A48"/>` + Array.from({ length: 41 }, (_, i) => `<rect x="${i * 20}" y="330" width="4" height="96" fill="#4A4A48"/>`).join('') + `<rect x="0" y="420" width="800" height="8" fill="#4A4A48"/>` : '') +
        (area === 'terrace' ? `<rect x="0" y="370" width="800" height="56" fill="#E9E1D0"/><rect x="0" y="366" width="800" height="8" fill="#D6CCB8"/>` : ''));
    case 'office-desk':
      return wrap(`<rect width="800" height="600" fill="#EFE9DE"/>${windowEl(470, 70, 240, 200)}<rect x="0" y="380" width="800" height="26" fill="#B58A60"/><rect x="0" y="406" width="800" height="194" fill="#E3D6C2"/><rect x="60" y="406" width="14" height="194" fill="#9A7350"/><rect x="726" y="406" width="14" height="194" fill="#9A7350"/>` +
        `<rect x="230" y="230" width="220" height="140" rx="8" fill="#2B2B2B"/><rect x="242" y="242" width="196" height="116" fill="#5A7A8A"/><rect x="320" y="370" width="40" height="12" fill="#3A3A38"/><rect x="270" y="372" width="140" height="8" rx="3" fill="#D9D4C8"/><rect x="560" y="330" width="40" height="52" rx="6" fill="#C4704A"/><rect x="80" y="300" width="120" height="16" fill="#2F4A2A"/><rect x="86" y="284" width="108" height="16" fill="#A7B89A"/>`);
    case 'kitchen':
      return wrap(`<rect width="800" height="600" fill="#F3EEE4"/>${windowEl(300, 60, 220, 170)}<rect x="0" y="40" width="240" height="140" fill="#FFFFFF"/><rect x="580" y="40" width="220" height="140" fill="#FFFFFF"/><rect x="0" y="330" width="800" height="18" fill="#D9CFBE"/><rect x="0" y="348" width="800" height="252" fill="#FFFFFF"/>` + Array.from({ length: 6 }, (_, i) => `<rect x="${20 + i * 132}" y="370" width="120" height="200" fill="#F1EDE4" stroke="#E2DACB"/>`).join('') + `<rect x="0" y="240" width="800" height="90" fill="#E8F0EC"/>`);
    case 'bedroom':
      return wrap(`<rect width="800" height="600" fill="#EDE6DA"/>${windowEl(520, 80, 200, 220)}<rect y="440" width="800" height="160" fill="#C9A982"/><path d="M0 440 H800" stroke="#B8986F" stroke-width="4"/>` +
        `<rect x="90" y="300" width="380" height="150" rx="14" fill="#F7F3EA"/><rect x="70" y="250" width="30" height="200" rx="8" fill="#8A6A4A"/><rect x="100" y="280" width="120" height="50" rx="16" fill="#FFFFFF"/><rect x="230" y="280" width="120" height="50" rx="16" fill="#FFFFFF"/><rect x="90" y="350" width="380" height="100" rx="10" fill="#A7B89A"/><rect x="490" y="370" width="70" height="80" rx="6" fill="#B08A64"/>`);
    case 'hostel-room':
      return wrap(`<rect width="800" height="600" fill="#E9ECE6"/>${windowEl(80, 90, 170, 180)}<rect y="450" width="800" height="150" fill="#BFB3A0"/><rect x="420" y="330" width="360" height="120" rx="8" fill="#5A6A7A"/><rect x="420" y="300" width="80" height="40" rx="10" fill="#FFFFFF"/><rect x="60" y="360" width="240" height="18" fill="#B58A60"/><rect x="70" y="378" width="10" height="72" fill="#9A7350"/><rect x="280" y="378" width="10" height="72" fill="#9A7350"/><rect x="560" y="80" width="160" height="12" fill="#B58A60"/>`);
    default: // living room
      return wrap(`<rect width="800" height="600" fill="#F1EBDF"/>${windowEl(110, 70, 260, 260)}<rect y="450" width="800" height="150" fill="#D2B48C"/>` + Array.from({ length: 9 }, (_, i) => `<path d="M${i * 100} 450 L${i * 100 - 60} 600" stroke="#C2A27A" stroke-width="2"/>`).join('') +
        `<rect x="420" y="300" width="330" height="120" rx="20" fill="#A7B89A"/><rect x="400" y="340" width="370" height="90" rx="18" fill="#8FA383"/><rect x="430" y="270" width="140" height="70" rx="16" fill="#B9C7AE"/><rect x="590" y="270" width="140" height="70" rx="16" fill="#B9C7AE"/><rect x="420" y="430" width="14" height="24" fill="#6B4E36"/><rect x="736" y="430" width="14" height="24" fill="#6B4E36"/><ellipse cx="400" cy="530" rx="220" ry="40" fill="#E8DCC6"/><rect x="520" y="140" width="120" height="90" fill="#FFFFFF" stroke="#D9CFBE" stroke-width="6"/><path d="M530 220 q30 -50 60 -20 t40 -10" stroke="#A7B89A" stroke-width="6" fill="none"/>`);
  }
}
export const roomDataUrl = (area: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(roomSvg(area));
