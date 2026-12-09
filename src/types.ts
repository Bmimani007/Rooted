// Shared data schema. Every feature (shop, search, designer, chatbot, cart, admin) reads this shape.
export type Family = 'plant' | 'accessory' | 'seed' | 'bundle';
export type Light = 'bright-direct' | 'bright-indirect' | 'low';
export type Water = 'low' | 'medium' | 'high';

export interface Variant { id: string; label: string; price: number; stock: number }
export interface ArtSpec { type: string; [k: string]: string | boolean | undefined }

export interface PlantInfo {
  botanicalName: string; light: Light; water: Water; maintenance: 1 | 2 | 3; petSafe: boolean;
  airPurifying: boolean; placement: 'indoor' | 'outdoor'; availability: 'sale' | 'trial' | 'both';
  trialDays: number; trialDeposit: number; spaces: string[];
  care: { light: string; water: string; soil: string; fertiliser: string; pruning: string; repotting: string };
}
export interface AccessoryInfo {
  material: string; dimensions: string; colour: string; nature: 'organic' | 'chemical' | 'neutral';
  usage: string; safety: string; organicAlternative: string; kind: string;
}
export interface SeedInfo {
  germinationDays: string; sowingSeason: string; sunlight: string; suitability: 'pot' | 'ground' | 'both';
  seedsPerPacket: number; difficulty: 'Easy' | 'Moderate' | 'Hard'; growGuide: string[];
}
export interface BundleInfo { items: { productId: string; qty: number }[]; audience: string; compareAt: number }

export interface Product {
  id: string; slug: string; sku: string; name: string; family: Family; category: string; subcategories: string[];
  shortDescription: string; description: string; price: number; salePrice: number | null; stock: number;
  status: 'draft' | 'published'; tags: string[]; images: string[]; art: ArtSpec; brand?: string;
  rating: number; reviewCount: number; createdAt: string; isNew: boolean; bestSeller: boolean; giftable: boolean;
  variants: Variant[]; plant?: PlantInfo; accessory?: AccessoryInfo; seed?: SeedInfo; bundle?: BundleInfo;
}

export interface CartLine {
  key: string; productId: string; variantId?: string; qty: number; mode: 'buy' | 'trial'; potAddOnId?: string;
}
export interface Address { name: string; phone: string; line1: string; city: string; pincode: string }
export type OrderStatus = 'Placed' | 'Packed' | 'Shipped' | 'Out for delivery' | 'Delivered' | 'Cancelled';
export interface OrderLine { productId: string; name: string; variant?: string; qty: number; price: number; mode: 'buy' | 'trial' }
export interface Order {
  id: string; createdAt: string; email: string; lines: OrderLine[]; subtotal: number; discount: number; delivery: number;
  total: number; coupon?: string; address: Address; deliveryOption: string; payment: string; status: OrderStatus; addToCollection: boolean;
}
export type TrialStatus = 'Requested' | 'Delivered' | 'Kept' | 'Return requested' | 'Returned';
export interface Trial {
  id: string; productId: string; productName: string; variant?: string; email: string; createdAt: string; deliveredAt?: string;
  trialDays: number; deposit: number; price: number; status: TrialStatus; address: Address; pickupSlot?: string;
}
export type BookingStatus = 'Confirmed' | 'Assigned' | 'Completed' | 'Cancelled';
export interface Booking {
  id: string; createdAt: string; email: string; service: string; areaType: string; size: string; date: string; slot: string;
  address: Address; gardenerId: string; note?: string; photo?: string; estimate: number; payment: 'paid' | 'after'; status: BookingStatus;
}
export interface Review {
  id: string; productId: string; author: string; rating: number; title: string; body: string; date: string;
  helpful: number; photos: string[]; status: 'approved' | 'pending' | 'rejected'; verified: boolean;
}
export interface Coupon { code: string; type: 'percent' | 'flat'; value: number; minOrder: number; active: boolean; description: string }
export interface User { email: string; name: string; isAdmin?: boolean; createdAt: string }
export interface CollectionPlant { id: string; name: string; photo?: string; productId?: string; addedOn: string; source: 'rooted' | 'manual' }
export interface SavedDesign {
  id: string; createdAt: string; title: string; budget: number; total: number; image: string;
  items: { productId: string; x: number; y: number; scale: number; rot: number }[]; photo?: string;
}
export interface ChatMessage { id: string; role: 'user' | 'assistant'; text: string; productIds?: string[]; image?: string; offerGardener?: boolean; checklist?: string[]; causes?: { cause: string; likelihood: string }[]; expert?: string }
export interface CommunityPost {
  id: string; author: string; avatarHue: number; category: string; title: string; body: string; createdAt: string;
  likes: number; liked?: boolean; replies: { author: string; body: string; createdAt: string }[]; image?: string; art?: ArtSpec; designId?: string;
}
export interface Article {
  slug: string; title: string; category: string; excerpt: string; author: string; date: string; readMins: number;
  art: ArtSpec; sections: { heading: string; paragraphs: string[] }[]; relatedProducts: string[]; status?: 'published' | 'draft';
}
