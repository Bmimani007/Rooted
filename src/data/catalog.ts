import type { Family } from '../types';

export interface Category { slug: string; label: string; family: Family; description: string; art: string }
export const FAMILY_META: Record<Exclude<Family, 'bundle'>, { label: string; path: string; blurb: string }> = {
  plant: { label: 'Plants', path: '/shop/plants', blurb: 'Healthy, hardened plants for Indian homes. Buy, or try at home first.' },
  accessory: { label: 'Accessories', path: '/shop/accessories', blurb: 'Pots, soil, stands, tools and organic-first plant care.' },
  seed: { label: 'Seeds', path: '/shop/seeds', blurb: 'Fresh, germination-tested seeds with sowing seasons for India.' },
};

export const CATEGORIES: Category[] = [
  { slug: 'indoor', label: 'Indoor', family: 'plant', description: 'Indoor plants that settle well into Indian flats and rooms.', art: 'monstera' },
  { slug: 'outdoor', label: 'Outdoor', family: 'plant', description: 'Sun-loving balcony and garden plants.', art: 'croton' },
  { slug: 'low-light', label: 'Low-Light', family: 'plant', description: 'Low light indoor plants for bedrooms, hallways and north-facing rooms.', art: 'snake' },
  { slug: 'air-purifying', label: 'Air-Purifying', family: 'plant', description: 'Leafy plants often chosen for fresher-feeling rooms.', art: 'palm' },
  { slug: 'pet-safe', label: 'Pet-Safe', family: 'plant', description: 'Plants considered non-toxic to cats and dogs.', art: 'spider' },
  { slug: 'flowering', label: 'Flowering', family: 'plant', description: 'Jasmine, hibiscus, roses and blooms for every season.', art: 'flower' },
  { slug: 'succulents-cacti', label: 'Succulents and Cacti', family: 'plant', description: 'Low-water plants for sunny sills and busy people.', art: 'succulent' },
  { slug: 'herbs-medicinal', label: 'Herbs and Medicinal', family: 'plant', description: 'Tulsi, mint, aloe vera, curry leaf and kitchen herbs.', art: 'herb' },
  { slug: 'bonsai', label: 'Bonsai', family: 'plant', description: 'Shaped miniature trees, from easy ficus to classic juniper.', art: 'bonsai' },
  { slug: 'palms', label: 'Palms', family: 'plant', description: 'Areca, kentia and parlour palms for a relaxed, tropical feel.', art: 'palm' },
  { slug: 'climbers-hanging', label: 'Climbers and Hanging', family: 'plant', description: 'Trailing vines and hanging baskets for shelves and balconies.', art: 'hanging' },
  { slug: 'exotic-rare', label: 'Exotic and Rare', family: 'plant', description: 'Collector plants with unusual leaves and forms.', art: 'calathea' },
  { slug: 'pots-planters', label: 'Pots and Planters', family: 'accessory', description: 'Ceramic, terracotta, cement, self-watering and hanging planters.', art: 'pot' },
  { slug: 'pot-plates', label: 'Pot Plates and Saucers', family: 'accessory', description: 'Saucers that keep floors and shelves dry.', art: 'saucer' },
  { slug: 'grass-carpets', label: 'Grass Carpets', family: 'accessory', description: 'Artificial turf rolls for balconies and terraces.', art: 'turf' },
  { slug: 'cocopeat', label: 'Cocopeat', family: 'accessory', description: 'Blocks, bricks and loose coir for light, airy soil.', art: 'bag' },
  { slug: 'compost', label: 'Compost', family: 'accessory', description: 'Vermicompost and kitchen-waste compost.', art: 'bag' },
  { slug: 'manure', label: 'Manure', family: 'accessory', description: 'Cow dung, organic manure and bone meal.', art: 'bag' },
  { slug: 'green-nets', label: 'Green Nets', family: 'accessory', description: 'Shade nets, climbing nets and bird nets.', art: 'net' },
  { slug: 'fertilisers', label: 'Fertilisers', family: 'accessory', description: 'NPK, urea, liquid, organic and slow-release feeds.', art: 'bottle' },
  { slug: 'stones-pebbles', label: 'Fancy Stones and Pebbles', family: 'accessory', description: 'White, black, river pebbles and decorative glass.', art: 'stones' },
  { slug: 'gardening-tools', label: 'Gardening Tools', family: 'accessory', description: 'Shears, trowels, watering cans, gloves and tool kits.', art: 'tool' },
  { slug: 'iron-stands', label: 'Iron Stands for Pots', family: 'accessory', description: 'Tiered, corner, wall and balcony-rail stands.', art: 'stand' },
  { slug: 'pest-control', label: 'Pest Control', family: 'accessory', description: 'Neem oil and organic sprays first, plus chemicals with clear safety notes.', art: 'bottle' },
  { slug: 'garden-decor', label: 'Garden Decor', family: 'accessory', description: 'Fairy lights, statues, fountains, feeders and chimes.', art: 'decor' },
  { slug: 'soil-mixes', label: 'Soil and Potting Mixes', family: 'accessory', description: 'Ready mixes for houseplants, succulents and aroids.', art: 'bag' },
  { slug: 'vegetables', label: 'Vegetables', family: 'seed', description: 'Vegetable seeds for India: tomato, chilli, palak, bhindi and more.', art: 'packet' },
  { slug: 'flowers', label: 'Flowers', family: 'seed', description: 'Flower seeds for balconies and beds.', art: 'packet' },
  { slug: 'grass-lawn', label: 'Grass and Lawn', family: 'seed', description: 'Bermuda, Mexican and ryegrass seed.', art: 'packet' },
  { slug: 'exotic', label: 'Exotic Plants', family: 'seed', description: 'Chia, dragon fruit, lavender, pitcher plant and more.', art: 'packet' },
  { slug: 'indoor-seeds', label: 'Indoor Plants', family: 'seed', description: 'Herbs, microgreens and wheatgrass to grow on a windowsill.', art: 'packet' },
];
export const catLabel = (slug: string, family?: Family) =>
  CATEGORIES.find((c) => c.slug === slug && (!family || c.family === family))?.label ??
  slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

export const SPACES = [
  { slug: 'bedroom', label: 'Bedroom', art: 'snake' },
  { slug: 'living-room', label: 'Living Room', art: 'monstera' },
  { slug: 'balcony', label: 'Balcony', art: 'flower' },
  { slug: 'terrace', label: 'Terrace', art: 'tree' },
  { slug: 'office-desk', label: 'Office Desk', art: 'zz' },
  { slug: 'hostel-room', label: 'Hostel / PG Room', art: 'pothos' },
  { slug: 'low-light', label: 'Low-Light Corners', art: 'peace' },
  { slug: 'kitchen', label: 'Kitchen', art: 'herb' },
  { slug: 'garden', label: 'Garden', art: 'banana' },
];
export const spaceLabel = (s: string) => SPACES.find((x) => x.slug === s)?.label ?? s;
