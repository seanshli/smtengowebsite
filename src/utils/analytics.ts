import { isInternalTraffic, recordSiteEvent } from './siteTracking'

// One GA4 stream per property. The container also loads a second stream of the first property;
// naming the targets keeps an enquiry from being counted twice there.
export const LEAD_TARGETS = ['G-EQFFG93K8C', 'G-NBM5CF9C5L']

/**
 * Report a sent enquiry to GA4 as `generate_lead`. The GTM container has no trigger for our own
 * dataLayer events, so `form_submit_success` never reached GA4 (0 in 28 days, checked 2026-12-29).
 * Carries the topic only, never what the visitor typed. If a GTM trigger is added later, remove this.
 */
export function reportLead(topic: string) {
    const gtag = typeof window === 'undefined' ? undefined : (window as any).gtag
    if (typeof gtag !== 'function' || isInternalTraffic()) return
    gtag('event', 'generate_lead', { send_to: LEAD_TARGETS, lead_topic: topic.slice(0, 40) })
}

export function useAnalytics() {
    const trackEvent = (eventName: string, params: object = {}) => {
        // our own copy (site_events) — independent of whether GTM loaded
        recordSiteEvent(eventName, params as Record<string, any>)
        // Team / automated sessions never reach GTM either (see siteTracking.isInternalTraffic).
        if (typeof window !== 'undefined' && (window as any).dataLayer && !isInternalTraffic()) {
            (window as any).dataLayer.push({
                event: eventName,
                ...params
            })
            console.log(`[Analytics] Tracked event: ${eventName}`, params)
        }
    }

    const trackPageView = (pagePath: string) => {
        trackEvent('page_view', { page_path: pagePath })
    }

    return {
        trackEvent,
        trackPageView
    }
}
