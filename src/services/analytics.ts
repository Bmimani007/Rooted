// Analytics placeholder. Wire real GA4 / Meta Pixel IDs in index.html; events are forwarded if those globals exist.
import { read, write } from './storage';

export type AnalyticsEvent =
  | 'photo_uploaded' | 'design_generated' | 'hotspot_clicked' | 'budget_set' | 'recommendation_viewed' | 'preview_used'
  | 'add_to_cart' | 'trial_requested' | 'trial_kept' | 'trial_returned' | 'gardener_booked' | 'checkout_started'
  | 'purchase_completed' | 'care_assistant_used' | 'review_submitted' | 'community_post_created' | 'admin_product_added' | 'page_view';

declare global { interface Window { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void } }

export function track(event: AnalyticsEvent, params: Record<string, unknown> = {}) {
  try {
    // Third-party tags only receive events after the visitor chooses "Accept all" on the cookie banner.
    const consented = read<string | null>('consent', null) === 'all';
    if (consented) {
    window.dataLayer?.push({ event, ...params });
    window.gtag?.('event', event, params);
    const pixelMap: Partial<Record<AnalyticsEvent, string>> = { add_to_cart: 'AddToCart', checkout_started: 'InitiateCheckout', purchase_completed: 'Purchase', page_view: 'PageView' };
    if (window.fbq) window.fbq(pixelMap[event] ? 'track' : 'trackCustom', pixelMap[event] ?? event, params);
    }
    if (event !== 'page_view') {
      const log = read<{ event: string; at: string; params: Record<string, unknown> }[]>('analytics', []);
      log.unshift({ event, at: new Date().toISOString(), params });
      write('analytics', log.slice(0, 150));
    }
    if (import.meta.env.DEV) console.debug('[analytics]', event, params);
  } catch { /* never break the UI for analytics */ }
}
