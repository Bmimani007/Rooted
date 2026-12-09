import type { Coupon, CommunityPost, Review } from '../types';

export const FREE_DELIVERY_MIN = 999;
export const DELIVERY_FEE = 79;
export const MAX_ACTIVE_TRIALS = 3;

export const COUPONS: Coupon[] = [
  { code: 'ROOTED10', type: 'percent', value: 10, minOrder: 0, active: true, description: '10% off your order (sample code)' },
  { code: 'GREENSTART', type: 'flat', value: 150, minOrder: 1499, active: true, description: '₹150 off orders above ₹1,499' },
  { code: 'MONSOON20', type: 'percent', value: 20, minOrder: 2000, active: false, description: 'Expired seasonal offer' },
];

export const SERVICEABLE = [
  { city: 'Hyderabad', prefixes: ['500', '501', '502'] },
  { city: 'Secunderabad', prefixes: ['500'] },
  { city: 'Bengaluru', prefixes: ['560', '562'] },
  { city: 'Pune', prefixes: ['411', '412'] },
];
export const checkPincode = (pin: string) => {
  if (!/^[1-9]\d{5}$/.test(pin)) return { valid: false, gardener: false, city: '', days: 0 };
  const hit = SERVICEABLE.find((c) => c.prefixes.some((p) => pin.startsWith(p)));
  return { valid: true, gardener: !!hit, city: hit?.city ?? '', days: hit ? 2 : 5 };
};

export const GARDEN_SERVICES = [
  { id: 'setup', name: 'Garden or balcony setup', price: 1499, duration: '3–4 hours', blurb: 'We plan, pot and arrange plants, soil and stands for your space.' },
  { id: 'maintenance', name: 'Monthly maintenance visit', price: 599, duration: '1–2 hours', blurb: 'Watering check, feeding, cleaning leaves and a health check.' },
  { id: 'pruning', name: 'Pruning and trimming', price: 449, duration: '1 hour', blurb: 'Shape overgrown plants, hedges and climbers.' },
  { id: 'repotting', name: 'Repotting', price: 399, duration: '1 hour', blurb: 'Move up to 5 plants into fresh soil and larger pots.' },
  { id: 'pest', name: 'Pest and disease treatment', price: 699, duration: '1–2 hours', blurb: 'Diagnose and treat pests, organic-first.' },
  { id: 'lawn', name: 'Lawn care', price: 899, duration: '2 hours', blurb: 'Mowing, edging, feeding and patch repair.' },
  { id: 'checkup', name: 'Plant-health check-up', price: 399, duration: '45 minutes', blurb: 'An expert looks at every plant and gives you a written care note.' },
  { id: 'cleanup', name: 'One-time clean-up', price: 799, duration: '2–3 hours', blurb: 'Clear dead plants, weeds and debris; refresh topsoil.' },
];
export const SIZE_MULT: Record<string, number> = { 'Small (under 50 sq ft)': 1, 'Medium (50–150 sq ft)': 1.4, 'Large (150–400 sq ft)': 2, 'Very large (400+ sq ft)': 3 };
export const TIME_SLOTS = ['8:00–10:00', '10:00–12:00', '12:00–14:00', '16:00–18:00'];

export const CARE_PLANS = [
  { id: 'basic', name: 'Basic', price: 799, visits: '1 visit a month', perks: ['Up to 15 plants', 'Watering and feeding check', 'Yellow-leaf clean-up', 'Care note after each visit'] },
  { id: 'plus', name: 'Plus', price: 1299, visits: '2 visits a month', perks: ['Up to 30 plants', 'Everything in Basic', 'Pruning and repotting (2 plants)', 'Organic pest treatment'], popular: true },
  { id: 'premium', name: 'Premium', price: 2499, visits: '4 visits a month', perks: ['Up to 60 plants or a terrace', 'Everything in Plus', 'Seasonal planting advice', 'Priority rescheduling'] },
];

export const GARDENERS = [
  { id: 'g1', name: 'Ramesh Kumar', years: 14, specialities: ['Terrace gardens', 'Vegetables', 'Fruit plants'], rating: 4.9, jobs: 612, languages: ['Telugu', 'Hindi', 'English'], city: 'Hyderabad', hue: 28 },
  { id: 'g2', name: 'Lakshmi Devi', years: 9, specialities: ['Indoor plants', 'Repotting', 'Pest care'], rating: 4.8, jobs: 438, languages: ['Telugu', 'Kannada', 'English'], city: 'Hyderabad', hue: 340 },
  { id: 'g3', name: 'Mohammed Irfan', years: 11, specialities: ['Lawns', 'Landscaping', 'Clean-ups'], rating: 4.8, jobs: 527, languages: ['Urdu', 'Hindi', 'Telugu'], city: 'Hyderabad', hue: 200 },
  { id: 'g4', name: 'Anitha Reddy', years: 7, specialities: ['Balcony setups', 'Herbs', 'Flowering plants'], rating: 4.9, jobs: 301, languages: ['Telugu', 'English'], city: 'Hyderabad', hue: 120 },
  { id: 'g5', name: 'Suresh Gowda', years: 16, specialities: ['Bonsai', 'Pruning', 'Rare plants'], rating: 4.7, jobs: 704, languages: ['Kannada', 'Hindi', 'English'], city: 'Bengaluru', hue: 60 },
  { id: 'g6', name: 'Priya Kulkarni', years: 6, specialities: ['Plant health check-ups', 'Low-light setups', 'Kitchen gardens'], rating: 4.8, jobs: 219, languages: ['Marathi', 'Hindi', 'English'], city: 'Pune', hue: 280 },
];

const NAMES = ['Ananya S.', 'Rahul M.', 'Sneha P.', 'Vikram R.', 'Meera K.', 'Arjun T.', 'Divya N.', 'Karthik V.', 'Pooja G.', 'Rohan D.', 'Ishita B.', 'Nikhil J.', 'Fatima A.', 'Siddharth L.', 'Kavya H.'];
const REVIEW_TEXT: [number, string, string][] = [
  [5, 'Arrived healthy and well packed', 'The plant came in a sturdy box with the pot wrapped in paper. Not a single broken leaf. It has already put out a new leaf in my bedroom.'],
  [5, 'Perfect for my hostel room', 'I only have a small window and this is doing great. The care card was simple and actually useful.'],
  [4, 'Good plant, slightly smaller than expected', 'Healthy and green, but a little smaller than the photo. Still happy with it and the price was fair.'],
  [5, 'The care assistant helped a lot', 'Leaves started yellowing in week two. The chatbot asked a few questions, told me I was overwatering, and it recovered.'],
  [5, 'Tried it at home first', 'Used the trial, loved how it looked in my living room and kept it. Paying only the balance was easy.'],
  [4, 'Nice quality', 'Good quality for the price. Delivery took one extra day but they kept me updated.'],
  [5, 'Gifted it to my parents', 'Ordered for my parents’ anniversary. They loved it and the handwritten card was a sweet touch.'],
  [3, 'Okay, needs better instructions', 'The product is fine but I wanted more detail on how much to use. Customer support answered quickly though.'],
  [5, 'Exactly as described', 'Looks great on my desk. Honest description, no surprises.'],
  [4, 'Works well', 'Does what it says. I would buy again.'],
];
export const SEED_REVIEWS = (productIds: string[]): Review[] =>
  productIds.flatMap((pid, i) =>
    [0, 1, 2].map((k) => {
      const [rating, title, body] = REVIEW_TEXT[(i * 3 + k) % REVIEW_TEXT.length];
      return {
        id: `r${i}-${k}`, productId: pid, author: NAMES[(i * 3 + k) % NAMES.length], rating, title, body,
        date: new Date(Date.UTC(2026, 10, 28 - ((i * 3 + k) % 60))).toISOString(), helpful: (i * 7 + k * 3) % 23,
        photos: [], status: 'approved' as const, verified: k !== 2,
      };
    }),
  );

export const COMMUNITY_CATEGORIES = ['Beginner Help', 'Low-Light Heroes', 'Balcony Gardens', 'Seed Sowers', 'Show Your Space'];
export const SEED_POSTS: CommunityPost[] = [
  { id: 'c1', author: 'Ananya S.', avatarHue: 20, category: 'Show Your Space', title: 'My 6×4 balcony after three months #MyRootedCorner', body: 'Started with one hibiscus and a tulsi. Now there are jasmine, two railing planters and fairy lights. The rail pot holders were a game changer for a tiny balcony.', createdAt: '2026-12-07T10:00:00Z', likes: 86, replies: [{ author: 'Rohan D.', body: 'The fairy lights look lovely. Which hibiscus is that?', createdAt: '2026-12-07T12:00:00Z' }, { author: 'Ananya S.', body: 'Double yellow! It flowers almost every week.', createdAt: '2026-12-07T13:10:00Z' }], art: { type: 'flower', bloom: '#F2C14E' } },
  { id: 'c2', author: 'Karthik V.', avatarHue: 200, category: 'Low-Light Heroes', title: 'ZZ plant in a windowless office cabin, 8 months in', body: 'Only tube lights, watered once every two weeks. Two new stems. If you have no window, this is the one.', createdAt: '2026-12-06T09:00:00Z', likes: 64, replies: [{ author: 'Meera K.', body: 'Saving this. My cabin is the same.', createdAt: '2026-12-06T11:00:00Z' }], art: { type: 'zz' } },
  { id: 'c3', author: 'Pooja G.', avatarHue: 330, category: 'Beginner Help', title: 'Why are my money plant leaves turning yellow?', body: 'Bottom leaves keep going yellow. It sits near the window and I water every day. What am I doing wrong?', createdAt: '2026-12-05T15:00:00Z', likes: 12, replies: [{ author: 'Lakshmi Devi (ROOTED gardener)', body: 'Daily watering is likely too much. Let the top 2–3 cm dry out first, and make sure the pot drains.', createdAt: '2026-12-05T16:00:00Z' }, { author: 'Pooja G.', body: 'Thank you! Switched to twice a week.', createdAt: '2026-12-06T08:00:00Z' }], art: { type: 'pothos' } },
  { id: 'c4', author: 'Vikram R.', avatarHue: 90, category: 'Seed Sowers', title: 'First tomato harvest from terrace grow bags', body: 'Sowed in October with the Seed Starter Kit. Transplanted at 4 leaves into 15-litre bags. Picked 2 kg this week.', createdAt: '2026-12-04T08:00:00Z', likes: 112, replies: [{ author: 'Siddharth L.', body: 'Which potting mix did you use?', createdAt: '2026-12-04T10:00:00Z' }], art: { type: 'tree', fruit: '#D9452F' } },
  { id: 'c5', author: 'Meera K.', avatarHue: 280, category: 'Show Your Space', title: 'Designed my reading corner with the AI Space Designer', body: 'Set a ₹6,000 budget. It suggested a parlour palm, a peace lily and a white corner stand. Swapped one pot for terracotta and bought the rest.', createdAt: '2026-12-03T18:00:00Z', likes: 97, replies: [], art: { type: 'palm' }, designId: 'shared' },
  { id: 'c6', author: 'Divya N.', avatarHue: 150, category: 'Balcony Gardens', title: 'Shade net for west-facing balcony in summer?', body: 'My plants burn every May. Is 50% shade net enough or should I go 75%?', createdAt: '2026-12-02T12:00:00Z', likes: 18, replies: [{ author: 'Ramesh Kumar (ROOTED gardener)', body: '50% is enough for most flowering plants. Use 75% only for ferns and calatheas.', createdAt: '2026-12-02T14:00:00Z' }], art: { type: 'net', col: '#2F5A2A' } },
  { id: 'c7', author: 'Rohan D.', avatarHue: 10, category: 'Beginner Help', title: 'Is neem oil safe around my cat?', body: 'Mealybugs on my jade. I have a cat who chews everything. What is safest?', createdAt: '2026-12-01T09:00:00Z', likes: 22, replies: [{ author: 'Ishita B.', body: 'Neem with a little soap worked for me. Keep the cat away until it dries.', createdAt: '2026-12-01T11:00:00Z' }], art: { type: 'jade' } },
  { id: 'c8', author: 'Ishita B.', avatarHue: 50, category: 'Low-Light Heroes', title: 'North-facing bedroom shelf', body: 'Heartleaf philodendron, snake plant moonshine and a haworthia. All happy with just indirect light.', createdAt: '2026-11-29T19:00:00Z', likes: 58, replies: [], art: { type: 'snake', leaf: '#9DB59A' } },
  { id: 'c9', author: 'Siddharth L.', avatarHue: 230, category: 'Seed Sowers', title: 'Microgreens in 7 days on a kitchen shelf', body: 'Sunflower and radish microgreens in a shallow tray with cocopeat. Harvested on day 7. Great for students.', createdAt: '2026-11-27T08:00:00Z', likes: 74, replies: [], art: { type: 'packet', col: '#9CCF5A' } },
  { id: 'c10', author: 'Fatima A.', avatarHue: 310, category: 'Balcony Gardens', title: 'Mogra finally flowering!', body: 'Took a year, lots of sun and a little bone meal. The whole flat smells amazing.', createdAt: '2026-11-25T07:00:00Z', likes: 131, replies: [{ author: 'Ananya S.', body: 'Beautiful! How often do you feed it?', createdAt: '2026-11-25T09:00:00Z' }], art: { type: 'flower', bloom: '#FFFFFF' } },
  { id: 'c11', author: 'Nikhil J.', avatarHue: 170, category: 'Show Your Space', title: 'PG room plant shelf on a budget', body: 'Spent under ₹1,500: money plant, spider plant, a moon cactus and a small stand. Room feels so much calmer.', createdAt: '2026-11-22T21:00:00Z', likes: 89, replies: [], art: { type: 'spider' } },
  { id: 'c12', author: 'Kavya H.', avatarHue: 0, category: 'Beginner Help', title: 'When should I repot a new plant?', body: 'Got a rubber plant last week. Should I repot right away?', createdAt: '2026-11-20T13:00:00Z', likes: 15, replies: [{ author: 'Priya Kulkarni (ROOTED gardener)', body: 'Wait 2–3 weeks so it settles in. Repot only if roots are coming out of the bottom.', createdAt: '2026-11-20T15:00:00Z' }], art: { type: 'rubber' } },
];

export const FAQS: { group: string; q: string; a: string }[] = [
  { group: 'Delivery', q: 'Where do you deliver and how long does it take?', a: 'We deliver plants and supplies across India. Hyderabad, Bengaluru and Pune usually get orders in 1–3 days; other cities in 4–7 days. Delivery is free on orders above ₹999, otherwise ₹79.' },
  { group: 'Delivery', q: 'How are plants packed?', a: 'Each plant is watered, its soil is covered, and the pot is wrapped and fixed inside a ventilated box with protective packaging so it travels upright.' },
  { group: 'Returns', q: 'What if my plant arrives damaged?', a: 'Send us a photo within 48 hours of delivery from the Returns page or your order. We replace or refund damaged plants at no cost.' },
  { group: 'Returns', q: 'Can I return accessories or seeds?', a: 'Unused accessories can be returned within 7 days. Seeds and opened soil or fertiliser cannot be returned for hygiene reasons, but we replace anything that arrives damaged.' },
  { group: 'Trial program', q: 'How does “Try at home” work?', a: 'Pick an eligible plant, pay a small refundable deposit, and live with the plant for its trial window (usually 7 days). Then keep it and pay the balance, or ask for a free pickup and get your deposit back.' },
  { group: 'Trial program', q: 'How many plants can I try at once?', a: 'Up to 3 trial plants at a time. The plant should be alive and reasonably cared for when we pick it up.' },
  { group: 'Gardener booking', q: 'Which cities have gardener visits?', a: 'Hyderabad and Secunderabad at launch, with Bengaluru and Pune in pilot. Enter your pincode during booking to check.' },
  { group: 'Gardener booking', q: 'Can I reschedule or cancel a visit?', a: 'Yes, from My Bookings in your account, up to 4 hours before the slot. There is no charge.' },
  { group: 'Photo privacy', q: 'What happens to the photos I upload?', a: 'Photos are used only to generate your recommendations and design. In this demo they stay in your own browser. You can delete them any time from Account → Privacy.' },
  { group: 'How our AI works', q: 'How are recommendations and designs made?', a: 'We combine what we can see in your photo with your answers about light, pets, budget and experience, then match plants from our catalogue. Photos cannot reliably show sunlight direction, seasons or ventilation, so we ask when we are unsure. Designs are visualisations; real plants may look slightly different.' },
  { group: 'How our AI works', q: 'Will you send me reminders?', a: 'No. ROOTED does not send push notifications or automatic watering reminders. Help is there whenever you ask for it.' },
  { group: 'Chemical safety', q: 'Do you sell chemical fertilisers and pesticides?', a: 'Yes, for specific problems. They carry a “Handle with care” badge, a safety panel and an organic alternative. We never recommend them first to homes with pets or children.' },
];
