// Generates src/data/products.seed.json — the sample catalogue the product service seeds from.
// Edit the compact tables below, then run `npm run seed`.
import { writeFileSync, mkdirSync } from 'node:fs';

const slugify = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let n = 0;
const rnd = (() => { let s = 42; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const pick = (a) => a[Math.floor(rnd() * a.length)];
const r1 = (a, b) => Math.round((a + rnd() * (b - a)) * 10) / 10;
const date = (i) => new Date(Date.UTC(2026, 10, 30) - i * 86400000 * 3).toISOString();
const round9 = (p) => Math.max(49, Math.round(p / 10) * 10 - 1);

const LIGHT = { 'bright-direct': 'Bright direct sun', 'bright-indirect': 'Bright indirect light', low: 'Low to medium light' };
const products = [];
function base(p) {
  n++;
  const id = `p${String(n).padStart(3, '0')}`;
  const prefix = { plant: 'PL', accessory: 'AC', seed: 'SD', bundle: 'BN' }[p.family];
  return {
    id, slug: slugify(p.name), sku: `RT-${prefix}-${String(n).padStart(4, '0')}`,
    status: 'published', images: [], tags: [], salePrice: null,
    rating: r1(4.1, 4.9), reviewCount: Math.floor(8 + rnd() * 240),
    stock: rnd() < 0.08 ? Math.floor(2 + rnd() * 5) : Math.floor(12 + rnd() * 90),
    createdAt: date(n), isNew: rnd() < 0.12, bestSeller: false, giftable: false,
    ...p,
  };
}

// ---------- PLANTS ----------
// [name, botanical, subcategories, art, light, water(low|medium|high), maintenance(1-3), petSafe, smallPrice, trial, spaces, blurb, extra]
const P = [
  ['Snake Plant Laurentii', 'Dracaena trifasciata Laurentii', ['indoor', 'low-light', 'air-purifying'], 'snake', 'low', 'low', 1, false, 349, true, ['bedroom', 'living-room', 'hostel-room', 'low-light', 'office-desk'], 'Upright leaves with golden edges. Survives low light and missed waterings.'],
  ['Snake Plant Moonshine', 'Dracaena trifasciata Moonshine', ['indoor', 'low-light', 'air-purifying'], 'snake', 'low', 'low', 1, false, 449, true, ['bedroom', 'living-room', 'low-light'], 'Silvery-green leaves that look calm in any corner.', { leaf: '#9DB59A' }],
  ['Snake Plant Cylindrica', 'Dracaena angolensis', ['indoor', 'low-light', 'exotic-rare'], 'snake', 'low', 'low', 1, false, 549, false, ['office-desk', 'living-room', 'low-light'], 'Round, spear-like leaves with a sculptural look.', { leaf: '#5F7F4E' }],
  ['ZZ Plant', 'Zamioculcas zamiifolia', ['indoor', 'low-light', 'air-purifying'], 'zz', 'low', 'low', 1, false, 499, true, ['bedroom', 'office-desk', 'hostel-room', 'low-light'], 'Glossy leaves that shrug off low light and busy weeks.'],
  ['Money Plant Green', 'Epipremnum aureum', ['indoor', 'climbers-hanging', 'air-purifying', 'low-light'], 'pothos', 'low', 'medium', 1, false, 199, true, ['hostel-room', 'bedroom', 'kitchen', 'low-light'], 'The classic Indian home plant. Grows in soil or water.', { leaf: '#4F8A3A' }],
  ['Money Plant Golden', 'Epipremnum aureum Golden', ['indoor', 'climbers-hanging', 'air-purifying'], 'pothos', 'bright-indirect', 'medium', 1, false, 229, false, ['living-room', 'kitchen', 'hostel-room'], 'Heart-shaped leaves splashed with yellow.', { leaf: '#8FA83A' }],
  ['Money Plant Marble Queen', 'Epipremnum aureum Marble Queen', ['indoor', 'climbers-hanging'], 'pothos', 'bright-indirect', 'medium', 1, false, 299, false, ['living-room', 'bedroom'], 'Cream-marbled leaves that brighten a shelf.', { leaf: '#B9C7A0' }],
  ['Peace Lily', 'Spathiphyllum wallisii', ['indoor', 'flowering', 'air-purifying', 'low-light'], 'peace', 'low', 'high', 2, false, 399, true, ['bedroom', 'living-room', 'low-light'], 'Dark leaves and white blooms. Droops to tell you it is thirsty.'],
  ['Rubber Plant Green', 'Ficus elastica', ['indoor', 'air-purifying'], 'rubber', 'bright-indirect', 'medium', 2, false, 549, true, ['living-room', 'office-desk'], 'Big, glossy leaves that grow into a small indoor tree.'],
  ['Rubber Plant Burgundy', 'Ficus elastica Burgundy', ['indoor', 'air-purifying'], 'rubber', 'bright-indirect', 'medium', 2, false, 599, false, ['living-room', 'bedroom'], 'Deep wine-coloured leaves for a dramatic corner.', { leaf: '#4A2A33' }],
  ['Fiddle Leaf Fig', 'Ficus lyrata', ['indoor', 'exotic-rare'], 'fiddle', 'bright-indirect', 'medium', 3, false, 899, true, ['living-room'], 'A statement tree with violin-shaped leaves. Loves a bright, steady spot.'],
  ['Monstera Deliciosa', 'Monstera deliciosa', ['indoor', 'exotic-rare', 'climbers-hanging'], 'monstera', 'bright-indirect', 'medium', 2, false, 799, true, ['living-room', 'bedroom'], 'Split leaves and a relaxed jungle feel.'],
  ['Monstera Adansonii', 'Monstera adansonii', ['indoor', 'climbers-hanging'], 'monstera', 'bright-indirect', 'medium', 2, false, 499, false, ['bedroom', 'living-room'], 'Swiss-cheese leaves that trail or climb.', { leaf: '#5E9448', small: true }],
  ['Philodendron Heartleaf', 'Philodendron hederaceum', ['indoor', 'climbers-hanging', 'low-light'], 'pothos', 'low', 'medium', 1, false, 249, false, ['hostel-room', 'bedroom', 'low-light'], 'Soft heart leaves that trail beautifully from a shelf.', { leaf: '#3F7D34' }],
  ['Philodendron Birkin', 'Philodendron Birkin', ['indoor', 'exotic-rare'], 'calathea', 'bright-indirect', 'medium', 2, false, 649, true, ['office-desk', 'bedroom'], 'Pinstriped leaves in cream and green.', { leaf: '#2F5A2A', stripe: '#F1EEDC' }],
  ['Philodendron Pink Princess', 'Philodendron erubescens Pink Princess', ['indoor', 'exotic-rare'], 'calathea', 'bright-indirect', 'medium', 3, false, 1499, false, ['living-room'], 'Rare variegated leaves with bubblegum-pink patches.', { leaf: '#2E3A2A', stripe: '#E59AB2' }],
  ['Aglaonema Red Valentine', 'Aglaonema commutatum', ['indoor', 'low-light', 'air-purifying'], 'calathea', 'low', 'medium', 1, false, 449, true, ['living-room', 'bedroom', 'low-light'], 'Pink-red leaves that stay bright even in low light.', { leaf: '#C25A6B', stripe: '#5A8A4A' }],
  ['Aglaonema Silver Bay', 'Aglaonema Silver Bay', ['indoor', 'low-light'], 'calathea', 'low', 'medium', 1, false, 399, false, ['office-desk', 'low-light'], 'Silver-centred leaves, very forgiving.', { leaf: '#5C7F55', stripe: '#D7DDCC' }],
  ['Lucky Bamboo', 'Dracaena sanderiana', ['indoor', 'low-light'], 'bamboo', 'low', 'medium', 1, false, 199, false, ['office-desk', 'hostel-room', 'kitchen'], 'Grows happily in water. A popular gift for new beginnings.'],
  ['Dracaena Marginata', 'Dracaena marginata', ['indoor', 'air-purifying'], 'palm', 'bright-indirect', 'low', 1, false, 549, false, ['living-room', 'office-desk'], 'Slim, red-edged leaves on tall canes.', { leaf: '#46703A', spiky: true }],
  ['Calathea Orbifolia', 'Goeppertia orbifolia', ['indoor', 'pet-safe', 'exotic-rare'], 'calathea', 'bright-indirect', 'high', 3, true, 699, false, ['bedroom', 'living-room'], 'Round, silver-striped leaves. Pet-safe and lovely in humid rooms.', { leaf: '#5E8A55', stripe: '#C9D7BD' }],
  ['Calathea Rattlesnake', 'Goeppertia lancifolia', ['indoor', 'pet-safe'], 'calathea', 'low', 'high', 2, true, 499, true, ['bedroom', 'low-light'], 'Wavy leaves with dark spots and purple undersides.', { leaf: '#7FA05A', stripe: '#2E4A28' }],
  ['Spider Plant', 'Chlorophytum comosum', ['indoor', 'pet-safe', 'air-purifying', 'climbers-hanging'], 'spider', 'bright-indirect', 'medium', 1, true, 199, true, ['hostel-room', 'kitchen', 'bedroom'], 'Pet-safe, fast growing and makes baby plants to share.'],
  ['Chinese Evergreen', 'Aglaonema modestum', ['indoor', 'low-light', 'air-purifying'], 'calathea', 'low', 'medium', 1, false, 349, false, ['office-desk', 'living-room', 'low-light'], 'Easy, leafy and steady in dim rooms.', { leaf: '#3F6B38', stripe: '#9DB58E' }],
  ['English Ivy', 'Hedera helix', ['indoor', 'climbers-hanging', 'air-purifying'], 'hanging', 'bright-indirect', 'medium', 2, false, 249, false, ['balcony', 'bedroom'], 'A classic trailing vine for hanging baskets.'],
  ['Syngonium Pink', 'Syngonium podophyllum', ['indoor'], 'calathea', 'bright-indirect', 'medium', 1, false, 249, false, ['office-desk', 'bedroom', 'hostel-room'], 'Arrow-shaped leaves washed in soft pink.', { leaf: '#D69AA0', stripe: '#88A86F' }],
  ['Dieffenbachia', 'Dieffenbachia seguine', ['indoor'], 'calathea', 'bright-indirect', 'medium', 2, false, 399, false, ['living-room'], 'Large patterned leaves. Keep away from pets and kids.', { leaf: '#5F8F45', stripe: '#E2E7B8' }],
  ['Croton Petra', 'Codiaeum variegatum', ['indoor', 'outdoor'], 'croton', 'bright-direct', 'medium', 2, false, 299, false, ['balcony', 'living-room', 'garden'], 'Leaves in red, orange and yellow. Loves sun.'],
  ['Anthurium Red', 'Anthurium andraeanum', ['indoor', 'flowering'], 'anthurium', 'bright-indirect', 'medium', 2, false, 599, true, ['living-room', 'office-desk'], 'Glossy red blooms that last for weeks.'],
  ['Boston Fern', 'Nephrolepis exaltata', ['indoor', 'pet-safe', 'air-purifying', 'climbers-hanging'], 'fern', 'bright-indirect', 'high', 2, true, 299, false, ['balcony', 'bedroom', 'kitchen'], 'Feathery fronds and pet-safe. Loves humidity.'],
  ['Maidenhair Fern', 'Adiantum raddianum', ['indoor', 'pet-safe', 'exotic-rare'], 'fern', 'bright-indirect', 'high', 3, true, 349, false, ['bedroom', 'kitchen'], 'Delicate, lacy fronds for plant lovers who enjoy a little care.', { leaf: '#7FAE5A' }],
  ['Areca Palm', 'Dypsis lutescens', ['indoor', 'palms', 'pet-safe', 'air-purifying'], 'palm', 'bright-indirect', 'medium', 2, true, 499, true, ['living-room', 'balcony', 'office-desk'], 'Soft, arching fronds. Pet-safe and great for big rooms.'],
  ['Kentia Palm', 'Howea forsteriana', ['indoor', 'palms', 'pet-safe', 'low-light'], 'palm', 'low', 'medium', 2, true, 1299, false, ['living-room', 'low-light'], 'Elegant, slow-growing palm that tolerates lower light.', { leaf: '#2F5E33' }],
  ['Parlour Palm', 'Chamaedorea elegans', ['indoor', 'palms', 'pet-safe', 'low-light'], 'palm', 'low', 'medium', 1, true, 349, true, ['bedroom', 'office-desk', 'low-light', 'hostel-room'], 'Small, pet-safe palm for desks and dim rooms.', { small: true }],
  ['Ponytail Palm', 'Beaucarnea recurvata', ['indoor', 'palms', 'pet-safe'], 'ponytail', 'bright-direct', 'low', 1, true, 599, false, ['office-desk', 'living-room'], 'A swollen trunk that stores water and a fountain of thin leaves.'],
  ['Fan Palm', 'Livistona chinensis', ['outdoor', 'palms'], 'palm', 'bright-direct', 'medium', 2, true, 699, false, ['balcony', 'terrace', 'garden'], 'Broad, fan-shaped fronds for sunny balconies.', { leaf: '#4D7F3F', fan: true }],
  ['Aloe Vera', 'Aloe barbadensis miller', ['succulents-cacti', 'herbs-medicinal', 'indoor'], 'aloe', 'bright-direct', 'low', 1, false, 199, false, ['kitchen', 'balcony', 'hostel-room'], 'Useful gel, easy care. Keep in your sunniest window.'],
  ['Jade Plant', 'Crassula ovata', ['succulents-cacti', 'indoor'], 'jade', 'bright-direct', 'low', 1, false, 249, false, ['office-desk', 'balcony', 'hostel-room'], 'Coin-like leaves, a symbol of good luck.'],
  ['Echeveria Lola', 'Echeveria Lola', ['succulents-cacti'], 'succulent', 'bright-direct', 'low', 1, true, 149, false, ['office-desk', 'hostel-room', 'balcony'], 'A pastel rosette that fits any windowsill.', { leaf: '#B9B6C9' }],
  ['Echeveria Elegans', 'Echeveria elegans', ['succulents-cacti', 'pet-safe'], 'succulent', 'bright-direct', 'low', 1, true, 149, false, ['office-desk', 'hostel-room'], 'Blue-green rosette, pet-safe and tiny.', { leaf: '#9CC3B8' }],
  ['Haworthia Zebra', 'Haworthiopsis attenuata', ['succulents-cacti', 'pet-safe', 'low-light'], 'aloe', 'bright-indirect', 'low', 1, true, 179, false, ['office-desk', 'hostel-room', 'low-light'], 'Striped little succulent that copes with less light.', { leaf: '#3F6B4A', small: true }],
  ['String of Pearls', 'Curio rowleyanus', ['succulents-cacti', 'climbers-hanging', 'exotic-rare'], 'pearls', 'bright-indirect', 'low', 2, false, 349, false, ['bedroom', 'office-desk'], 'Bead-like leaves that spill over the pot.'],
  ["Burro's Tail", 'Sedum morganianum', ['succulents-cacti', 'climbers-hanging', 'pet-safe'], 'pearls', 'bright-direct', 'low', 2, true, 349, false, ['balcony', 'bedroom'], 'Plump, braided stems for a hanging pot.', { leaf: '#8DB99A' }],
  ['Snake-skin Cactus', 'Euphorbia trigona', ['succulents-cacti', 'outdoor'], 'cactus', 'bright-direct', 'low', 1, false, 299, false, ['balcony', 'terrace'], 'Tall, ribbed stems with a desert feel.'],
  ['Moon Cactus', 'Gymnocalycium mihanovichii', ['succulents-cacti', 'exotic-rare'], 'cactus', 'bright-indirect', 'low', 1, false, 199, false, ['office-desk', 'hostel-room'], 'A bright grafted top on a green base. Cheerful desk buddy.', { bloom: '#E8604C', small: true }],
  ['Succulent Set of 4', 'Assorted Echeveria, Haworthia, Sedum', ['succulents-cacti'], 'succulent', 'bright-direct', 'low', 1, false, 549, false, ['office-desk', 'hostel-room', 'balcony'], 'Four hand-picked succulents in matching mini pots.', { leaf: '#A6C29A' }],
  ['Tulsi Rama', 'Ocimum tenuiflorum', ['herbs-medicinal', 'outdoor'], 'herb', 'bright-direct', 'medium', 1, true, 149, false, ['balcony', 'terrace', 'kitchen', 'garden'], 'Green holy basil for the balcony. Fragrant and useful.'],
  ['Tulsi Krishna', 'Ocimum tenuiflorum Krishna', ['herbs-medicinal', 'outdoor'], 'herb', 'bright-direct', 'medium', 1, true, 169, false, ['balcony', 'terrace', 'garden'], 'Purple-leaf holy basil with a stronger aroma.', { leaf: '#5A3E5E' }],
  ['Mint', 'Mentha spicata', ['herbs-medicinal', 'pet-safe'], 'herb', 'bright-indirect', 'high', 1, true, 129, false, ['kitchen', 'balcony'], 'Fresh mint for chai and chutney. Grows fast.', { leaf: '#5FA648' }],
  ['Curry Leaf', 'Murraya koenigii', ['herbs-medicinal', 'outdoor'], 'tree', 'bright-direct', 'medium', 2, true, 249, false, ['balcony', 'terrace', 'garden'], 'Fresh kadi patta for every tadka.', { small: true }],
  ['Lemongrass', 'Cymbopogon citratus', ['herbs-medicinal', 'outdoor'], 'grass', 'bright-direct', 'medium', 1, false, 149, false, ['balcony', 'terrace', 'kitchen'], 'Citrus-scented grass for tea and cooking.'],
  ['Ashwagandha', 'Withania somnifera', ['herbs-medicinal', 'outdoor'], 'herb', 'bright-direct', 'low', 2, false, 199, false, ['terrace', 'garden'], 'A traditional Ayurvedic herb that loves sun and dry soil.', { leaf: '#7C9A5A' }],
  ['Brahmi', 'Bacopa monnieri', ['herbs-medicinal'], 'herb', 'bright-indirect', 'high', 1, true, 179, false, ['kitchen', 'balcony'], 'Small, succulent-like leaves. Likes moist soil.', { leaf: '#6EA457' }],
  ['Stevia', 'Stevia rebaudiana', ['herbs-medicinal'], 'herb', 'bright-direct', 'medium', 2, true, 199, false, ['kitchen', 'balcony'], 'Naturally sweet leaves you can add to tea.'],
  ['Coriander Starter Plant', 'Coriandrum sativum', ['herbs-medicinal'], 'herb', 'bright-indirect', 'medium', 1, true, 99, false, ['kitchen', 'balcony'], 'Ready-grown dhaniya for quick harvests.', { leaf: '#6CB04A' }],
  ['Sweet Basil Starter Plant', 'Ocimum basilicum', ['herbs-medicinal', 'pet-safe'], 'herb', 'bright-direct', 'medium', 1, true, 129, false, ['kitchen', 'balcony'], 'Italian basil for pasta and pesto.'],
  ['Mogra Jasmine', 'Jasminum sambac', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 2, true, 249, false, ['balcony', 'terrace', 'garden'], 'Fragrant white blooms through summer.', { bloom: '#FFFFFF' }],
  ['Chameli Jasmine', 'Jasminum grandiflorum', ['flowering', 'outdoor', 'climbers-hanging'], 'flower', 'bright-direct', 'medium', 2, true, 249, false, ['balcony', 'garden'], 'A climbing jasmine with starry, scented flowers.', { bloom: '#FBF4E6' }],
  ['Hibiscus Red', 'Hibiscus rosa-sinensis', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 2, true, 299, false, ['balcony', 'terrace', 'garden'], 'Big red blooms almost all year in Indian weather.', { bloom: '#D63A3A' }],
  ['Hibiscus Double Yellow', 'Hibiscus rosa-sinensis', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 2, true, 349, false, ['balcony', 'terrace'], 'Ruffled, double yellow flowers.', { bloom: '#F2C14E' }],
  ['Rose Desi Gulab', 'Rosa indica', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 3, false, 249, false, ['terrace', 'garden', 'balcony'], 'Fragrant pink desi rose for pots and beds.', { bloom: '#D9668A' }],
  ['Rose Hybrid Red', 'Rosa hybrid', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 3, false, 299, false, ['terrace', 'garden'], 'Classic long-stem red rose.', { bloom: '#B3263A' }],
  ['Bougainvillea', 'Bougainvillea glabra', ['flowering', 'outdoor', 'climbers-hanging'], 'flower', 'bright-direct', 'low', 1, false, 299, false, ['balcony', 'terrace', 'garden'], 'Paper-like magenta bracts that love heat and little water.', { bloom: '#C2307E' }],
  ['Marigold Plant', 'Tagetes erecta', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 1, true, 99, false, ['balcony', 'terrace', 'garden'], 'Cheerful orange genda, ready to bloom.', { bloom: '#F08A24' }],
  ['Geranium', 'Pelargonium hortorum', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 2, false, 199, false, ['balcony'], 'Clusters of coral flowers for winter balconies.', { bloom: '#E8604C' }],
  ['Orchid Phalaenopsis', 'Phalaenopsis hybrid', ['flowering', 'indoor', 'pet-safe', 'exotic-rare'], 'orchid', 'bright-indirect', 'low', 3, true, 1199, true, ['living-room', 'bedroom', 'office-desk'], 'Graceful blooms that last for months. Pet-safe.'],
  ['Adenium Desert Rose', 'Adenium obesum', ['flowering', 'outdoor', 'succulents-cacti'], 'adenium', 'bright-direct', 'low', 2, false, 399, false, ['balcony', 'terrace'], 'A swollen trunk and pink trumpet flowers. Loves heat.'],
  ['Lavender', 'Lavandula angustifolia', ['flowering', 'outdoor', 'exotic-rare'], 'lavender', 'bright-direct', 'low', 3, false, 349, false, ['balcony', 'terrace'], 'Fragrant purple spikes. Best in cooler, dry weather.'],
  ['Chrysanthemum', 'Chrysanthemum morifolium', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 2, false, 199, false, ['balcony', 'terrace'], 'Pom-pom blooms for winter colour.', { bloom: '#F2D14E' }],
  ['Petunia', 'Petunia hybrida', ['flowering', 'outdoor', 'pet-safe', 'climbers-hanging'], 'flower', 'bright-direct', 'medium', 1, true, 129, false, ['balcony'], 'Trumpet flowers that spill from hanging baskets.', { bloom: '#9A4FB5' }],
  ['Ixora', 'Ixora coccinea', ['flowering', 'outdoor'], 'flower', 'bright-direct', 'medium', 2, true, 249, false, ['garden', 'balcony', 'terrace'], 'Round clusters of red-orange flowers.', { bloom: '#E3462F' }],
  ['Plumeria Champa', 'Plumeria rubra', ['flowering', 'outdoor'], 'tree', 'bright-direct', 'low', 2, false, 499, false, ['terrace', 'garden'], 'Fragrant champa flowers on a small tree.', { bloom: '#FFF4D6' }],
  ['Bamboo Palm', 'Chamaedorea seifrizii', ['outdoor', 'palms', 'pet-safe', 'indoor'], 'palm', 'bright-indirect', 'medium', 2, true, 699, false, ['balcony', 'living-room'], 'Clumping canes that make a soft green screen.'],
  ['Ficus Topiary Ball', 'Ficus benjamina', ['outdoor'], 'topiary', 'bright-direct', 'medium', 2, false, 899, false, ['balcony', 'terrace', 'garden'], 'A neatly clipped ball on a single stem.'],
  ['Lemon Plant', 'Citrus limon', ['outdoor'], 'tree', 'bright-direct', 'medium', 2, true, 399, false, ['terrace', 'garden', 'balcony'], 'Grafted lemon that fruits in a large pot.', { fruit: '#F2D14E' }],
  ['Dwarf Guava', 'Psidium guajava', ['outdoor'], 'tree', 'bright-direct', 'medium', 2, true, 449, false, ['terrace', 'garden'], 'Compact guava for big terrace pots.', { fruit: '#A6C24E' }],
  ['Pomegranate Plant', 'Punica granatum', ['outdoor', 'flowering'], 'tree', 'bright-direct', 'low', 2, true, 449, false, ['terrace', 'garden'], 'Orange flowers, then ruby fruit.', { fruit: '#C0392B' }],
  ['Dwarf Papaya', 'Carica papaya', ['outdoor'], 'papaya', 'bright-direct', 'medium', 2, true, 299, false, ['terrace', 'garden'], 'Fast-growing papaya for terrace gardens.'],
  ['Dwarf Banana', 'Musa acuminata Dwarf Cavendish', ['outdoor', 'exotic-rare'], 'banana', 'bright-direct', 'high', 2, true, 599, false, ['terrace', 'garden'], 'Broad tropical leaves that can fruit in a large tub.'],
  ['Ficus Bonsai', 'Ficus microcarpa', ['bonsai', 'indoor'], 'bonsai', 'bright-indirect', 'medium', 3, false, 999, true, ['office-desk', 'living-room'], 'A shaped ficus bonsai, the easiest one to start with.'],
  ['Jade Bonsai', 'Portulacaria afra', ['bonsai', 'succulents-cacti'], 'bonsai', 'bright-direct', 'low', 2, true, 799, false, ['office-desk', 'balcony'], 'Succulent bonsai that forgives missed waterings.', { leaf: '#6FA05A' }],
  ['Juniper Bonsai', 'Juniperus procumbens', ['bonsai', 'outdoor'], 'bonsai', 'bright-direct', 'medium', 3, false, 1499, false, ['balcony', 'terrace'], 'Classic needle bonsai. Needs outdoor sun.', { leaf: '#3E6B4A' }],
  ['Banyan Bonsai', 'Ficus benghalensis', ['bonsai', 'exotic-rare'], 'bonsai', 'bright-direct', 'medium', 3, false, 1999, false, ['living-room', 'balcony'], 'India’s national tree in miniature, with aerial roots.', { leaf: '#2F5E33' }],
  ['Pothos Hanging Basket', 'Epipremnum aureum', ['climbers-hanging', 'indoor', 'low-light'], 'hanging', 'low', 'medium', 1, false, 449, true, ['balcony', 'living-room', 'low-light'], 'A full money plant ready to hang.', { leaf: '#6E9E3A' }],
  ['String of Hearts', 'Ceropegia woodii', ['climbers-hanging', 'pet-safe', 'exotic-rare'], 'hanging', 'bright-indirect', 'low', 2, true, 399, false, ['bedroom', 'office-desk'], 'Tiny heart leaves on long, thin vines.', { leaf: '#8E8FA6' }],
  ['Wandering Jew', 'Tradescantia zebrina', ['climbers-hanging', 'indoor'], 'hanging', 'bright-indirect', 'medium', 1, false, 199, false, ['balcony', 'bedroom'], 'Purple-silver striped trailing leaves.', { leaf: '#7E5A8E' }],
  ['Syngonium Hanging Basket', 'Syngonium podophyllum', ['climbers-hanging', 'indoor'], 'hanging', 'bright-indirect', 'medium', 1, false, 399, false, ['balcony', 'kitchen'], 'Arrowhead leaves in a ready hanger.', { leaf: '#88A86F' }],
];
const careFor = (light, water, maint, name, botanical) => ({
  light: `${LIGHT[light]}. ${light === 'low' ? 'A few metres from a window is fine; avoid dark cupboards.' : light === 'bright-direct' ? 'Give it at least 4–6 hours of sun, ideally a south or west balcony.' : 'Near an east or north window, or a bright room out of harsh afternoon sun.'}`,
  water: water === 'low' ? 'Water only when the soil is fully dry, every 10–15 days in summer and less in winter. Overwatering is the main risk.' : water === 'high' ? 'Keep the soil lightly moist. Water when the top 1 cm feels dry, usually every 2–3 days in summer.' : 'Water when the top 2–3 cm of soil is dry, usually once or twice a week. Empty the saucer after 30 minutes.',
  soil: water === 'low' ? 'Fast-draining mix: 40% potting soil, 30% coarse sand or perlite, 30% cocopeat.' : 'Airy potting mix: 50% garden soil, 30% cocopeat, 20% vermicompost.',
  fertiliser: `Feed with vermicompost or a balanced organic liquid feed once a month from March to October. Skip in winter.${maint === 3 ? ' Use half strength; this plant is sensitive to salts.' : ''}`,
  pruning: 'Remove yellow or damaged leaves at the base with clean shears. Trim leggy stems in spring to keep it bushy.',
  repotting: `Repot every ${maint === 1 ? '2–3' : '1–2'} years, or when roots come out of the drainage hole. Go up only one pot size (about 5 cm).`,
});
P.forEach(([name, botanical, subs, art, light, water, maint, petSafe, price, trial, spaces, blurb, extra = {}]) => {
  const indoor = subs.includes('indoor') || light !== 'bright-direct';
  const p = base({
    family: 'plant', category: subs[0], subcategories: subs, name,
    shortDescription: blurb,
    description: `${blurb} ${name} (${botanical}) is grown in our partner nurseries and hardened for Indian homes before it ships. It arrives in a 4-inch nursery pot (small), 6-inch (medium) or 8-inch (large), with care instructions and a moisture check card.\n\n${maint === 1 ? 'A good pick if you are new to plants or often away from home.' : maint === 2 ? 'Needs a little attention, but rewards you with steady growth.' : 'Best for plant lovers who enjoy checking in every few days.'} ${petSafe ? 'It is considered non-toxic to cats and dogs.' : 'Keep it out of reach of pets and small children, as the leaves can upset the stomach if chewed.'}`,
    price, art: { type: art, ...extra },
    tags: [...subs, light, ...(petSafe ? ['pet-safe'] : [])],
    plant: {
      botanicalName: botanical, light, water, maintenance: maint, petSafe,
      airPurifying: subs.includes('air-purifying'), placement: indoor ? 'indoor' : 'outdoor',
      availability: trial ? 'both' : 'sale', trialDays: trial ? (maint === 3 ? 10 : 7) : 0,
      trialDeposit: trial ? Math.max(99, round9(price * 0.3)) : 0, spaces, care: careFor(light, water, maint, name, botanical),
    },
    variants: [
      { id: 's', label: 'Small (4" pot)', price, stock: 30 },
      { id: 'm', label: 'Medium (6" pot)', price: round9(price * 1.7), stock: 22 },
      { id: 'l', label: 'Large (8" pot)', price: round9(price * 2.7), stock: 9 },
    ],
    giftable: ['Peace Lily', 'Lucky Bamboo', 'Orchid Phalaenopsis', 'Jade Plant', 'ZZ Plant', 'Money Plant Golden', 'Ficus Bonsai', 'Anthurium Red', 'Succulent Set of 4', 'Snake Plant Laurentii'].includes(name),
  });
  products.push(p);
});

// ---------- ACCESSORIES ----------
// [name, category, art, price, material, nature(organic|chemical|neutral), brand, extra]
const A = [
  ['Ceramic Pot Matte White 6"', 'pots-planters', ['pot', { pot: '#F4F1EA' }], 449, 'Ceramic', 'neutral', 'ROOTED Studio', { colour: 'White', dimensions: '15 × 15 cm', sub: 'ceramic' }],
  ['Ceramic Pot Sage Green 8"', 'pots-planters', ['pot', { pot: '#A7B89A' }], 649, 'Ceramic', 'neutral', 'ROOTED Studio', { colour: 'Sage', dimensions: '20 × 19 cm', sub: 'ceramic' }],
  ['Ceramic Pot Charcoal Ribbed 10"', 'pots-planters', ['pot', { pot: '#3A3A38', ribbed: true }], 999, 'Ceramic', 'neutral', 'ROOTED Studio', { colour: 'Charcoal', dimensions: '25 × 23 cm', sub: 'ceramic' }],
  ['Terracotta Pot Classic 6"', 'pots-planters', ['pot', { pot: '#C4704A' }], 149, 'Terracotta', 'neutral', 'Mitti Craft', { colour: 'Terracotta', dimensions: '15 × 13 cm', sub: 'terracotta' }],
  ['Terracotta Pot Classic 10"', 'pots-planters', ['pot', { pot: '#B8653F' }], 299, 'Terracotta', 'neutral', 'Mitti Craft', { colour: 'Terracotta', dimensions: '25 × 22 cm', sub: 'terracotta' }],
  ['Terracotta Planter Set of 3', 'pots-planters', ['pot', { pot: '#C97B55', trio: true }], 399, 'Terracotta', 'neutral', 'Mitti Craft', { colour: 'Terracotta', dimensions: '10, 13 and 15 cm', sub: 'terracotta' }],
  ['Cement Planter Grey 12"', 'pots-planters', ['pot', { pot: '#9B9B95', square: true }], 899, 'Cement', 'neutral', 'Urban Stone', { colour: 'Grey', dimensions: '30 × 30 cm', sub: 'cement' }],
  ['Fibreglass Planter Tall Black', 'pots-planters', ['pot', { pot: '#2E2E2C', tall: true }], 1899, 'Fibreglass', 'neutral', 'Urban Stone', { colour: 'Black', dimensions: '35 × 60 cm', sub: 'fibre' }],
  ['Plastic Nursery Pots Pack of 10', 'pots-planters', ['pot', { pot: '#2F2F2F', trio: true }], 199, 'Recycled plastic', 'neutral', 'GreenBasics', { colour: 'Black', dimensions: '15 cm each', sub: 'plastic' }],
  ['Self-Watering Pot White 7"', 'pots-planters', ['pot', { pot: '#FFFFFF', selfwater: true }], 549, 'Plastic', 'neutral', 'AquaRoot', { colour: 'White', dimensions: '18 × 17 cm', sub: 'self-watering' }],
  ['Self-Watering Pot Terracotta Look 10"', 'pots-planters', ['pot', { pot: '#C4704A', selfwater: true }], 749, 'Plastic', 'neutral', 'AquaRoot', { colour: 'Terracotta', dimensions: '25 × 23 cm', sub: 'self-watering' }],
  ['Macramé Plant Hanger', 'pots-planters', ['hanger', {}], 299, 'Cotton rope', 'neutral', 'Knot & Leaf', { colour: 'Natural', dimensions: '90 cm long', sub: 'hanging' }],
  ['Hanging Basket Coir 10"', 'pots-planters', ['hanger', { pot: '#8A5A3B' }], 349, 'Coir and metal', 'neutral', 'GreenBasics', { colour: 'Brown', dimensions: '25 cm', sub: 'hanging' }],
  ['Railing Planter Box', 'pots-planters', ['pot', { pot: '#5A6B4A', square: true, wide: true }], 499, 'Plastic', 'neutral', 'GreenBasics', { colour: 'Olive', dimensions: '60 × 18 cm', sub: 'plastic' }],
  ['Terracotta Saucer 6"', 'pot-plates', ['saucer', { pot: '#C4704A' }], 79, 'Terracotta', 'neutral', 'Mitti Craft', { colour: 'Terracotta', dimensions: '16 cm' }],
  ['Ceramic Saucer White 8"', 'pot-plates', ['saucer', { pot: '#F4F1EA' }], 149, 'Ceramic', 'neutral', 'ROOTED Studio', { colour: 'White', dimensions: '20 cm' }],
  ['Plastic Pot Plates Pack of 5', 'pot-plates', ['saucer', { pot: '#3A3A38' }], 149, 'Plastic', 'neutral', 'GreenBasics', { colour: 'Black', dimensions: '15–25 cm' }],
  ['Grass Carpet 10mm (2 × 1 m)', 'grass-carpets', ['turf', {}], 699, 'Polyethylene', 'neutral', 'TurfTown', { colour: 'Green', dimensions: '2 × 1 m, 10 mm pile' }],
  ['Grass Carpet 25mm (2 × 1 m)', 'grass-carpets', ['turf', { dense: true }], 1099, 'Polyethylene', 'neutral', 'TurfTown', { colour: 'Green', dimensions: '2 × 1 m, 25 mm pile' }],
  ['Grass Carpet 35mm (2 × 2 m)', 'grass-carpets', ['turf', { dense: true }], 2399, 'Polyethylene', 'neutral', 'TurfTown', { colour: 'Green', dimensions: '2 × 2 m, 35 mm pile' }],
  ['Cocopeat Block 5 kg', 'cocopeat', ['bag', { label: '#8A5A3B', block: true }], 299, 'Coir pith', 'organic', 'CocoCore', { dimensions: 'Expands to about 75 L' }],
  ['Cocopeat Brick 650 g (Pack of 3)', 'cocopeat', ['bag', { label: '#9C6B48', block: true }], 199, 'Coir pith', 'organic', 'CocoCore', { dimensions: '3 bricks, about 9 L each' }],
  ['Loose Cocopeat 5 L', 'cocopeat', ['bag', { label: '#8A5A3B' }], 149, 'Coir pith', 'organic', 'CocoCore', { dimensions: '5 L bag' }],
  ['Vermicompost 5 kg', 'compost', ['bag', { label: '#4A3A2A' }], 249, 'Earthworm castings', 'organic', 'Kenchua Organics', { dimensions: '5 kg bag' }],
  ['Kitchen-Waste Compost 2 kg', 'compost', ['bag', { label: '#5A4A32' }], 179, 'Composted food waste', 'organic', 'Kenchua Organics', { dimensions: '2 kg bag' }],
  ['Cow Dung Manure 5 kg', 'manure', ['bag', { label: '#6B4E2E' }], 199, 'Aged cow dung', 'organic', 'Gaushala Naturals', { dimensions: '5 kg bag' }],
  ['Organic Manure Mix 3 kg', 'manure', ['bag', { label: '#55603A' }], 229, 'Dung, neem cake, compost', 'organic', 'Gaushala Naturals', { dimensions: '3 kg bag' }],
  ['Bone Meal 1 kg', 'manure', ['bag', { label: '#D9CBA8' }], 199, 'Steamed bone meal', 'organic', 'Kenchua Organics', { dimensions: '1 kg pouch' }],
  ['Shade Net 50% (3 × 3 m)', 'green-nets', ['net', { col: '#2F5A2A' }], 449, 'HDPE', 'neutral', 'NetGuard', { dimensions: '3 × 3 m' }],
  ['Shade Net 75% (3 × 5 m)', 'green-nets', ['net', { col: '#1F3F1F' }], 899, 'HDPE', 'neutral', 'NetGuard', { dimensions: '3 × 5 m' }],
  ['Climbing Net for Creepers (2 × 3 m)', 'green-nets', ['net', { col: '#5A8A4A', wide: true }], 299, 'Nylon', 'neutral', 'NetGuard', { dimensions: '2 × 3 m' }],
  ['Bird Net (4 × 4 m)', 'green-nets', ['net', { col: '#3A3A3A' }], 399, 'Nylon', 'neutral', 'NetGuard', { dimensions: '4 × 4 m' }],
  ['Urea Fertiliser 1 kg', 'fertilisers', ['bag', { label: '#E9E4D6', chem: true }], 99, 'Urea (46% N)', 'chemical', 'KisanPlus', { dimensions: '1 kg pouch' }],
  ['NPK 19-19-19 Water Soluble 500 g', 'fertilisers', ['bag', { label: '#3C6FB5', chem: true }], 249, 'NPK 19:19:19', 'chemical', 'KisanPlus', { dimensions: '500 g pouch' }],
  ['Liquid Plant Food 500 ml', 'fertilisers', ['bottle', { col: '#4F8A3A' }], 299, 'Liquid NPK with micronutrients', 'chemical', 'GrowWell', { dimensions: '500 ml bottle' }],
  ['Organic Seaweed Liquid Fertiliser 250 ml', 'fertilisers', ['bottle', { col: '#2F5A4A' }], 349, 'Seaweed extract', 'organic', 'GrowWell', { dimensions: '250 ml bottle' }],
  ['Slow-Release Fertiliser Granules 400 g', 'fertilisers', ['bag', { label: '#C4704A', chem: true }], 399, 'Coated NPK 14-14-14', 'chemical', 'GrowWell', { dimensions: '400 g tub' }],
  ['Neem Cake Powder 1 kg', 'fertilisers', ['bag', { label: '#6B7A3A' }], 179, 'Neem seed cake', 'organic', 'Kenchua Organics', { dimensions: '1 kg pouch' }],
  ['White Pebbles 1 kg', 'stones-pebbles', ['stones', { col: '#F2F0EA' }], 149, 'Natural stone', 'neutral', 'StoneCraft', { colour: 'White', dimensions: '1 kg, 1–2 cm' }],
  ['Black Pebbles 1 kg', 'stones-pebbles', ['stones', { col: '#2E2E2C' }], 169, 'Natural stone', 'neutral', 'StoneCraft', { colour: 'Black', dimensions: '1 kg, 1–2 cm' }],
  ['River Pebbles Mixed 2 kg', 'stones-pebbles', ['stones', { col: '#A89A86', mixed: true }], 249, 'Natural stone', 'neutral', 'StoneCraft', { colour: 'Mixed', dimensions: '2 kg, 2–4 cm' }],
  ['Decorative Glass Stones 500 g', 'stones-pebbles', ['stones', { col: '#7FB6C2', glass: true }], 199, 'Glass', 'neutral', 'StoneCraft', { colour: 'Aqua', dimensions: '500 g' }],
  ['Pruning Shears', 'gardening-tools', ['tool', { tool: 'shears' }], 349, 'Carbon steel', 'neutral', 'TrueCut', { dimensions: '20 cm' }],
  ['Hand Trowel', 'gardening-tools', ['tool', { tool: 'trowel' }], 199, 'Stainless steel', 'neutral', 'TrueCut', { dimensions: '30 cm' }],
  ['Hand Fork', 'gardening-tools', ['tool', { tool: 'fork' }], 199, 'Stainless steel', 'neutral', 'TrueCut', { dimensions: '30 cm' }],
  ['Watering Can 2 L', 'gardening-tools', ['tool', { tool: 'can' }], 349, 'Metal, powder coated', 'neutral', 'GreenBasics', { colour: 'Sage', dimensions: '2 L' }],
  ['Mist Spray Bottle 500 ml', 'gardening-tools', ['tool', { tool: 'spray' }], 149, 'Plastic', 'neutral', 'GreenBasics', { dimensions: '500 ml' }],
  ['Garden Gloves', 'gardening-tools', ['tool', { tool: 'gloves' }], 149, 'Cotton with grip', 'neutral', 'GreenBasics', { dimensions: 'Free size' }],
  ['5-Piece Gardening Tool Kit', 'gardening-tools', ['tool', { tool: 'kit' }], 899, 'Steel with wooden handles', 'neutral', 'TrueCut', { dimensions: 'Trowel, fork, rake, weeder, shears' }],
  ['Tiered Iron Plant Stand Black', 'iron-stands', ['stand', { col: '#2B2B2B', tiered: true }], 1299, 'Iron, powder coated', 'neutral', 'IronLeaf', { colour: 'Black', dimensions: '3 tiers, 90 cm tall' }],
  ['Corner Plant Stand White', 'iron-stands', ['stand', { col: '#BDB6A6', tiered: true }], 1199, 'Iron, powder coated', 'neutral', 'IronLeaf', { colour: 'White', dimensions: '4 tiers, 100 cm tall' }],
  ['Wall-Mounted Pot Holder Gold (Set of 2)', 'iron-stands', ['stand', { col: '#C9A44C', wall: true }], 699, 'Iron', 'neutral', 'IronLeaf', { colour: 'Gold', dimensions: 'Fits 6" pots' }],
  ['Balcony Rail Pot Holder', 'iron-stands', ['stand', { col: '#2B2B2B', rail: true }], 399, 'Iron', 'neutral', 'IronLeaf', { colour: 'Black', dimensions: 'Fits rails up to 8 cm' }],
  ['Single Pot Stand Mid-Century Gold', 'iron-stands', ['stand', { col: '#C9A44C' }], 799, 'Iron', 'neutral', 'IronLeaf', { colour: 'Gold', dimensions: '45 cm tall' }],
  ['Cold-Pressed Neem Oil 250 ml', 'pest-control', ['bottle', { col: '#6B7A3A' }], 249, 'Neem oil (Azadirachtin)', 'organic', 'Kenchua Organics', { dimensions: '250 ml' }],
  ['Insecticidal Soap Spray 500 ml', 'pest-control', ['bottle', { col: '#7FA05A', spray: true }], 299, 'Potassium soap', 'organic', 'GrowWell', { dimensions: '500 ml ready-to-use' }],
  ['Copper Fungicide 100 g', 'pest-control', ['bag', { label: '#3C7FB5', chem: true }], 199, 'Copper oxychloride 50% WP', 'chemical', 'KisanPlus', { dimensions: '100 g' }],
  ['Insecticide Spray Imidacloprid 100 ml', 'pest-control', ['bottle', { col: '#B53C3C', chem: true }], 299, 'Imidacloprid 17.8% SL', 'chemical', 'KisanPlus', { dimensions: '100 ml' }],
  ['Sticky Yellow Traps (Pack of 10)', 'pest-control', ['decor', { kind: 'trap' }], 149, 'Card with glue', 'organic', 'GreenBasics', { dimensions: '10 × 15 cm each' }],
  ['Warm Fairy Lights 10 m', 'garden-decor', ['decor', { kind: 'lights' }], 399, 'Copper wire LED', 'neutral', 'Glow & Grow', { dimensions: '10 m, USB powered' }],
  ['Solar Garden Lights (Set of 4)', 'garden-decor', ['decor', { kind: 'solar' }], 899, 'ABS and solar panel', 'neutral', 'Glow & Grow', { dimensions: '35 cm stakes' }],
  ['Buddha Garden Statue', 'garden-decor', ['decor', { kind: 'statue' }], 1199, 'Resin', 'neutral', 'Aangan Decor', { dimensions: '30 cm' }],
  ['Tabletop Water Fountain', 'garden-decor', ['decor', { kind: 'fountain' }], 1999, 'Resin with pump', 'neutral', 'Aangan Decor', { dimensions: '35 cm' }],
  ['Hanging Bird Feeder', 'garden-decor', ['decor', { kind: 'feeder' }], 449, 'Wood and metal', 'neutral', 'Aangan Decor', { dimensions: '25 cm' }],
  ['Brass Wind Chime', 'garden-decor', ['decor', { kind: 'chime' }], 549, 'Brass', 'neutral', 'Aangan Decor', { dimensions: '45 cm' }],
  ['Premium Potting Mix 5 kg', 'soil-mixes', ['bag', { label: '#3E2E22' }], 299, 'Soil, cocopeat, compost, perlite', 'organic', 'ROOTED Studio', { dimensions: '5 kg bag' }],
  ['Succulent and Cactus Mix 2 kg', 'soil-mixes', ['bag', { label: '#B08A5A' }], 199, 'Sand, grit, cocopeat', 'organic', 'ROOTED Studio', { dimensions: '2 kg bag' }],
  ['Aroid Mix for Monstera 3 kg', 'soil-mixes', ['bag', { label: '#5A4030' }], 349, 'Bark, perlite, cocopeat, compost', 'organic', 'ROOTED Studio', { dimensions: '3 kg bag' }],
  ['Perlite 1 L', 'soil-mixes', ['bag', { label: '#EDEDE6' }], 149, 'Expanded volcanic glass', 'neutral', 'GreenBasics', { dimensions: '1 L' }],
  ['Garden Soil Red 10 kg', 'soil-mixes', ['bag', { label: '#8A3E2A' }], 249, 'Red soil', 'organic', 'GreenBasics', { dimensions: '10 kg bag' }],
];
const SAFETY = 'Wear gloves and a mask while handling. Measure the dose; never use more than the label says. Keep away from children, pets, food and water. Store in the original pack in a cool, locked place. Wash hands after use. Not recommended for homes with pets or small children unless used exactly as directed.';
const ORGANIC_ALT = { 'fertilisers': 'vermicompost-5-kg', 'pest-control': 'cold-pressed-neem-oil-250-ml' };
A.forEach(([name, category, [art, artx], price, material, nature, brand, extra]) => {
  const chem = nature === 'chemical';
  const usage = {
    'fertilisers': chem ? 'Dissolve the stated dose in water (usually 1 teaspoon per 5 L for NPK, 1/2 teaspoon per pot for urea). Apply to moist soil, never on dry roots or leaves in hot sun. Use once every 3–4 weeks in the growing season.' : 'Mix into the top soil or dilute as per the label. Apply every 2–4 weeks during the growing season.',
    'pest-control': chem ? 'Dilute exactly as per the label. Spray in the early morning or evening, covering the undersides of leaves. Do not spray edible plants within 14 days of harvest.' : 'Mix 5 ml neem oil with 2 ml liquid soap in 1 L warm water. Spray every 5–7 days until pests are gone. Test on one leaf first.',
  }[category] || 'Use as described in the product overview.';
  const p = base({
    family: 'accessory', category, subcategories: [category, ...(extra.sub ? [extra.sub] : [])], name, brand, price,
    shortDescription: chem ? `${material}. Effective, but handle with care.` : `${material}${extra.colour ? ` · ${extra.colour}` : ''}. ${extra.dimensions}.`,
    description: `${name} by ${brand}. ${chem ? 'A fast-acting chemical product for specific problems. We always suggest trying an organic option first.' : nature === 'organic' ? 'Organic and safe for homes with pets and children when used as directed.' : 'Made to last on Indian balconies and indoors.'}\n\nMaterial: ${material}. Size: ${extra.dimensions}.`,
    art: { type: art, ...artx }, tags: [category, nature, material.toLowerCase()],
    accessory: {
      material, dimensions: extra.dimensions, colour: extra.colour || '', nature, usage,
      safety: chem ? SAFETY : nature === 'organic' ? 'Safe when used as directed. Keep the pack sealed and dry.' : 'No special precautions.',
      organicAlternative: chem ? ORGANIC_ALT[category] || 'vermicompost-5-kg' : '', kind: extra.sub || category,
    },
    variants: [],
  });
  products.push(p);
});

// ---------- SEEDS ----------
// [name, category, colour, germinationDays, season, sunlight, suitability, seedsPerPacket, difficulty, price]
const S = [
  ['Tomato Hybrid Seeds', 'vegetables', '#D9452F', '6–10', 'Jun–Jul, Oct–Nov', 'Full sun', 'both', 50, 'Easy', 79],
  ['Green Chilli Seeds', 'vegetables', '#4F8A3A', '8–14', 'Feb–Mar, Jun–Jul', 'Full sun', 'both', 60, 'Easy', 69],
  ['Brinjal Seeds', 'vegetables', '#6B3E7E', '7–12', 'Jun–Jul, Oct–Nov', 'Full sun', 'both', 50, 'Moderate', 69],
  ['Okra (Bhindi) Seeds', 'vegetables', '#6EA457', '5–8', 'Feb–Mar, Jun–Jul', 'Full sun', 'ground', 30, 'Easy', 59],
  ['Spinach (Palak) Seeds', 'vegetables', '#3F7D34', '6–10', 'Sep–Feb', 'Partial sun', 'pot', 200, 'Easy', 49],
  ['Coriander Seeds', 'vegetables', '#6CB04A', '7–14', 'Oct–Feb', 'Partial sun', 'pot', 300, 'Easy', 39],
  ['Cucumber Seeds', 'vegetables', '#5A8A3A', '4–7', 'Feb–Apr, Jun–Jul', 'Full sun', 'both', 20, 'Easy', 79],
  ['Bottle Gourd (Lauki) Seeds', 'vegetables', '#9CBF6A', '6–10', 'Feb–Mar, Jun–Jul', 'Full sun', 'ground', 15, 'Easy', 59],
  ['Pumpkin Seeds', 'vegetables', '#E0882F', '6–10', 'Feb–Mar, Jun–Jul', 'Full sun', 'ground', 15, 'Easy', 69],
  ['Carrot Seeds', 'vegetables', '#EB7A2B', '10–18', 'Sep–Dec', 'Full sun', 'both', 300, 'Moderate', 59],
  ['Radish (Mooli) Seeds', 'vegetables', '#E4E0EC', '3–6', 'Sep–Jan', 'Full sun', 'both', 150, 'Easy', 49],
  ['French Beans Seeds', 'vegetables', '#5F9444', '6–10', 'Feb–Mar, Sep–Oct', 'Full sun', 'both', 30, 'Easy', 69],
  ['Capsicum Seeds', 'vegetables', '#3C8A3A', '10–15', 'Jun–Jul, Oct–Nov', 'Full sun', 'both', 30, 'Moderate', 89],
  ['Methi (Fenugreek) Seeds', 'vegetables', '#7FAE5A', '3–5', 'Sep–Mar', 'Partial sun', 'pot', 400, 'Easy', 39],
  ['Marigold Seeds', 'flowers', '#F08A24', '5–8', 'Jun–Jul, Sep–Oct', 'Full sun', 'both', 100, 'Easy', 49],
  ['Zinnia Mixed Seeds', 'flowers', '#E3462F', '5–7', 'Feb–Apr, Jun–Jul', 'Full sun', 'both', 50, 'Easy', 59],
  ['Cosmos Seeds', 'flowers', '#E58AB0', '7–10', 'Jun–Jul, Sep–Nov', 'Full sun', 'both', 50, 'Easy', 59],
  ['Sunflower Dwarf Seeds', 'flowers', '#F2C14E', '7–10', 'Feb–Apr, Jun–Jul', 'Full sun', 'both', 25, 'Easy', 69],
  ['Petunia Mixed Seeds', 'flowers', '#9A4FB5', '10–14', 'Sep–Nov', 'Full sun', 'pot', 100, 'Moderate', 99],
  ['Balsam Seeds', 'flowers', '#D9466F', '7–10', 'Jun–Aug', 'Partial sun', 'both', 50, 'Easy', 49],
  ['Portulaca Mixed Seeds', 'flowers', '#F25C7A', '7–14', 'Feb–Jun', 'Full sun', 'pot', 200, 'Easy', 59],
  ['Sweet Pea Seeds', 'flowers', '#C48AD9', '10–15', 'Oct–Nov', 'Full sun', 'both', 25, 'Moderate', 99],
  ['Dahlia Mixed Seeds', 'flowers', '#C2307E', '7–14', 'Sep–Nov', 'Full sun', 'both', 25, 'Moderate', 109],
  ['Bermuda Grass Seeds 250 g', 'grass-lawn', '#5FA648', '7–14', 'Feb–Jun', 'Full sun', 'ground', 0, 'Moderate', 349],
  ['Mexican Grass Seeds 250 g', 'grass-lawn', '#4F9A3A', '10–20', 'Feb–Jul', 'Full sun', 'ground', 0, 'Moderate', 399],
  ['Ryegrass Seeds 250 g', 'grass-lawn', '#6CB04A', '5–10', 'Oct–Jan', 'Partial sun', 'ground', 0, 'Easy', 299],
  ['Chia Seeds for Sowing', 'exotic', '#7A7A7A', '3–7', 'Oct–Feb', 'Full sun', 'both', 200, 'Easy', 99],
  ['Dragon Fruit Seeds', 'exotic', '#D63A8A', '10–20', 'Mar–Jun', 'Full sun', 'pot', 30, 'Hard', 149],
  ['Microgreens Mix Seeds 100 g', 'exotic', '#7FBF4E', '2–4', 'All year', 'Bright indirect', 'pot', 0, 'Easy', 149],
  ['Lavender Seeds', 'exotic', '#8E6BBF', '14–28', 'Oct–Dec', 'Full sun', 'pot', 50, 'Hard', 129],
  ['Bonsai Tree Mix Seeds', 'exotic', '#3E6B4A', '20–40', 'Feb–Apr', 'Bright indirect', 'pot', 25, 'Hard', 199],
  ['Pitcher Plant Seeds', 'exotic', '#A63A3A', '30–60', 'Mar–Jun', 'Bright indirect', 'pot', 15, 'Hard', 249],
  ['Basil Seeds (Indoor)', 'indoor', '#4F8A3A', '5–10', 'All year', 'Bright indirect', 'pot', 100, 'Easy', 49],
  ['Mint Seeds (Indoor)', 'indoor', '#5FA648', '10–15', 'All year', 'Bright indirect', 'pot', 100, 'Moderate', 59],
  ['Aloe Vera Seeds', 'indoor', '#7FA05A', '14–30', 'Mar–Jun', 'Bright light', 'pot', 10, 'Hard', 129],
  ['Microgreens Starter Seeds 50 g', 'indoor', '#9CCF5A', '2–4', 'All year', 'Bright indirect', 'pot', 0, 'Easy', 99],
  ['Wheatgrass Seeds 250 g', 'indoor', '#7FBF4E', '2–3', 'All year', 'Bright indirect', 'pot', 0, 'Easy', 99],
  ['Lemon Balm Seeds', 'indoor', '#9CBF6A', '10–14', 'Sep–Feb', 'Bright indirect', 'pot', 50, 'Moderate', 79],
  ['Cherry Tomato Seeds', 'vegetables', '#E03A2F', '6–10', 'Jun–Jul, Oct–Nov', 'Full sun', 'pot', 30, 'Easy', 89],
  ['Amaranthus (Chaulai) Seeds', 'vegetables', '#B53C5A', '4–7', 'Feb–Jul', 'Full sun', 'both', 300, 'Easy', 39],
];
S.forEach(([name, cat0, col, germ, season, sun, suit, per, diff, price]) => {
  const category = cat0 === 'indoor' ? 'indoor-seeds' : cat0;
  const p = base({
    family: 'seed', category, subcategories: [category], name, price,
    shortDescription: `Germinates in ${germ} days · Sow ${season} · ${sun}.`,
    description: `${name} packed fresh for Indian climates, with a germination test on every batch. ${suit === 'pot' ? 'Grows well in pots and grow bags on a balcony.' : suit === 'ground' ? 'Best sown in the ground or a large raised bed.' : 'Works in pots, grow bags or garden beds.'}\n\n${per ? `About ${per} seeds per packet.` : 'Sold by weight.'} Store the packet in a cool, dry place and use within 12 months.`,
    art: { type: 'packet', col }, tags: [category, diff.toLowerCase(), 'seeds'],
    seed: {
      germinationDays: germ, sowingSeason: season, sunlight: sun, suitability: suit, seedsPerPacket: per, difficulty: diff,
      growGuide: [
        `Fill a seed tray or pot with a 50:50 mix of cocopeat and vermicompost and moisten it.`,
        `Sow seeds ${per > 150 || per === 0 ? 'thinly across the surface and cover with a light layer of mix' : 'about 1 cm deep, 2–3 per cell'}.`,
        `Mist daily and keep in ${sun === 'Full sun' ? 'a warm, bright spot; move to full sun once sprouted' : 'bright, indirect light'}. Expect sprouts in ${germ} days.`,
        `${suit === 'ground' ? 'Transplant to the ground' : 'Thin or transplant to a larger pot'} when seedlings have 3–4 true leaves.`,
        `Feed with vermicompost every 3 weeks and water when the top soil feels dry.`,
      ],
    },
    variants: [],
  });
  products.push(p);
});

// ---------- BUNDLES ----------
const bySlug = (s) => { const p = products.find((x) => x.slug === s); if (!p) throw new Error('missing ' + s); return p.id; };
const B = [
  ['Hostel Starter Kit', 'Students in hostels and PGs with one small window', ['snake-plant-laurentii', 'money-plant-green', 'terracotta-pot-classic-6', 'premium-potting-mix-5-kg', 'mist-spray-bottle-500-ml'], 'Two nearly unkillable plants, a pot, soil and a mister. Everything fits on a study table.'],
  ['Desk Buddies', 'Work-from-home desks and office cubicles', ['zz-plant', 'haworthia-zebra', 'moon-cactus', 'ceramic-pot-matte-white-6'], 'Three small, low-light-friendly plants that stay neat on a desk.'],
  ['Balcony Garden Kit', 'Sunny balconies that want colour and herbs', ['hibiscus-red', 'tulsi-rama', 'mogra-jasmine', 'railing-planter-box', 'vermicompost-5-kg', 'balcony-rail-pot-holder'], 'Flowers, tulsi and a rail planter to turn a bare balcony green.'],
  ['Low-Light Living Room Kit', 'Living rooms without direct sun', ['peace-lily', 'zz-plant', 'aglaonema-silver-bay', 'parlour-palm', 'tiered-iron-plant-stand-black'], 'Four shade-tolerant plants and a stand to group them.'],
  ['Gifting Set', 'Housewarmings, birthdays and thank-yous', ['peace-lily', 'ceramic-pot-sage-green-8', 'warm-fairy-lights-10-m'], 'A peace lily in a sage pot with warm fairy lights and a handwritten card.'],
  ['Kitchen Herb Garden', 'Home cooks with a sunny kitchen window', ['mint', 'sweet-basil-starter-plant', 'coriander-starter-plant', 'tulsi-rama', 'terracotta-planter-set-of-3', 'vermicompost-5-kg'], 'Four herbs, three terracotta pots and compost for steady harvests.'],
  ['Seed Starter Kit', 'Beginners who want to grow from seed', ['tomato-hybrid-seeds', 'marigold-seeds', 'basil-seeds-indoor', 'cocopeat-brick-650-g-pack-of-3', 'plastic-nursery-pots-pack-of-10'], 'Three easy seed packets, cocopeat, a tray of nursery pots and a sowing guide.'],
  ['Pest Care Kit', 'Anyone fighting mealybugs, aphids or fungus gnats', ['cold-pressed-neem-oil-250-ml', 'insecticidal-soap-spray-500-ml', 'sticky-yellow-traps-pack-of-10', 'mist-spray-bottle-500-ml', 'garden-gloves'], 'Organic-first pest control with simple step-by-step instructions.'],
  ['Terrace Vegetable Garden Kit', 'Terraces with 6+ hours of sun', ['tomato-hybrid-seeds', 'green-chilli-seeds', 'brinjal-seeds', 'okra-bhindi-seeds', 'spinach-palak-seeds', 'premium-potting-mix-5-kg', 'cow-dung-manure-5-kg', 'shade-net-50-3-3-m'], 'Five vegetable seed packets, soil, manure and a shade net for summer.'],
  ['New Home Kit', 'First flats and new homes', ['snake-plant-laurentii', 'areca-palm', 'money-plant-golden', 'ceramic-pot-matte-white-6', 'ceramic-pot-sage-green-8', 'watering-can-2-l'], 'Three easy plants for the living room, bedroom and entrance, with pots and a watering can.'],
  ['Succulent Lover Set', 'Sunny windowsills and gifting', ['succulent-set-of-4', 'jade-plant', 'succulent-and-cactus-mix-2-kg', 'white-pebbles-1-kg'], 'Low-water succulents, gritty mix and white pebbles for a tidy finish.'],
  ['Pet-Friendly Home Kit', 'Homes with cats and dogs', ['spider-plant', 'areca-palm', 'calathea-rattlesnake', 'boston-fern', 'cold-pressed-neem-oil-250-ml'], 'Only plants considered non-toxic to pets, plus organic neem oil.'],
];
B.forEach(([name, audience, slugs, desc], i) => {
  const items = slugs.map((s) => ({ productId: bySlug(s), qty: 1 }));
  const total = items.reduce((t, it) => t + products.find((p) => p.id === it.productId).price, 0);
  const price = round9(total * 0.85);
  products.push(base({
    family: 'bundle', category: 'bundles', subcategories: ['bundles'], name, price,
    shortDescription: desc, description: `${desc}\n\nWho it is for: ${audience}. Bought separately these items cost ₹${total.toLocaleString('en-IN')}.`,
    art: { type: 'kit' }, bundle: { items, audience, compareAt: total }, tags: ['bundle', 'kit'], variants: [],
    giftable: ['Gifting Set', 'Succulent Lover Set', 'Desk Buddies', 'New Home Kit'].includes(name), stock: 25 + i,
  }));
});

// best sellers + a few sale prices
['snake-plant-laurentii', 'money-plant-green', 'peace-lily', 'zz-plant', 'areca-palm', 'monstera-deliciosa', 'vermicompost-5-kg', 'cold-pressed-neem-oil-250-ml', 'tomato-hybrid-seeds', 'hostel-starter-kit', 'self-watering-pot-white-7', 'tulsi-rama'].forEach((s) => (products.find((p) => p.slug === s).bestSeller = true));
['rubber-plant-burgundy', 'ceramic-pot-charcoal-ribbed-10', 'tiered-iron-plant-stand-black', 'marigold-seeds', 'string-of-pearls'].forEach((s) => { const p = products.find((x) => x.slug === s); p.salePrice = round9(p.price * 0.85); });

mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/products.seed.json', JSON.stringify(products, null, 1));
const fam = products.reduce((m, p) => ((m[p.family] = (m[p.family] || 0) + 1), m), {});
console.log('Seeded', products.length, 'products', fam, 'trial-eligible', products.filter((p) => p.plant?.availability !== 'sale' && p.plant).length);
