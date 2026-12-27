import posthog, { type CaptureResult } from 'posthog-js'

export const ANALYTICS_CHOICE_KEY = 'rtl_analytics_consent'
const LEGACY_CHOICE_KEY = 'cookie_consent'
type Decision = 'granted' | 'denied'
export type AnalyticsChoice = Decision | 'pending'

let initialized = false
let choice: AnalyticsChoice = 'pending'

export function readAnalyticsChoice(): AnalyticsChoice {
	try {
		const storage = window.localStorage
		const saved = storage.getItem(ANALYTICS_CHOICE_KEY)
		if (saved === '1') return 'granted'
		if (saved === '0') return 'denied'

		const legacy = storage.getItem(LEGACY_CHOICE_KEY)
		if (legacy === 'yes' || legacy === 'no') {
			storage.setItem(ANALYTICS_CHOICE_KEY, legacy === 'yes' ? '1' : '0')
			storage.removeItem(LEGACY_CHOICE_KEY)
			return legacy === 'yes' ? 'granted' : 'denied'
		}
	} catch {
		// Analytics storage stays off when the browser cannot read the preference.
	}
	return 'pending'
}

const publicSections = new Set([
	'about',
	'cities',
	'create-review',
	'faq',
	'landlord',
	'login',
	'privacy-policy',
	'resources',
	'reviews',
	'terms-and-conditions',
	'zips',
])
const safeProperties = new Set([
	'token', // PostHog's public project key is required for ingestion.
	'distinct_id',
	'$device_id',
	'$session_id',
	'$window_id',
	'$cookieless_mode',
	'$lib',
	'$lib_version',
	'active_filter_count',
	'category',
	'chart_request_failed',
	'chart_status_code',
	'country',
	'field',
	'filter_types',
	'has_rating_data',
	'has_rent_data',
	'locale',
	'main_request_failed',
	'main_status_code',
	'marker_count',
	'method',
	'metric',
	'open',
	'result_count',
	'search_type',
	'share',
	'sort_option',
	'source',
	'stage',
	'status_code',
	'tab',
])

// Only send known public sources. A full hostname can identify a private workspace.
const referralDomains = [
	'google.com',
	'google.ca',
	'google.co.uk',
	'google.com.au',
	'bing.com',
	'duckduckgo.com',
	'search.yahoo.com',
	'ecosia.org',
	'reddit.com',
	'facebook.com',
	'instagram.com',
	'linkedin.com',
	't.co',
	'x.com',
	'twitter.com',
	'bsky.app',
	'youtube.com',
	'chatgpt.com',
	'perplexity.ai',
]

function referralProperties() {
	if (!document.referrer)
		return { $referring_domain: '$direct', $referrer: '$direct' }
	try {
		const url = new URL(document.referrer)
		if (
			!['http:', 'https:'].includes(url.protocol) ||
			url.hostname === window.location.hostname
		)
			return {}
		const domain = referralDomains.find(
			(source) =>
				url.hostname === source || url.hostname.endsWith(`.${source}`),
		)
		if (domain)
			return {
				$referring_domain: domain,
				$referrer: `${url.protocol}//${domain}/`,
			}
	} catch {
		// Leave malformed and unrecognized sources unattributed.
	}
	return {}
}

function filterBrowserEvent(event: CaptureResult): CaptureResult | null {
	if (
		choice === 'pending' ||
		(choice === 'denied' && event.properties.$cookieless_mode !== true) ||
		(event.event.startsWith('$') && event.event !== '$pageview')
	) {
		return null
	}
	const segments = window.location.pathname.split('/').filter(Boolean)
	const prefix = segments[0] === 'fr-CA' ? '/fr-CA' : ''
	const section = segments[prefix ? 1 : 0]
	const page = section ? (publicSections.has(section) ? section : 'other') : ''
	const pathname = `${prefix}/${page}`
	const properties = Object.fromEntries(
		Object.entries(event.properties).filter(([key]) => safeProperties.has(key)),
	)
	return {
		uuid: event.uuid,
		event: event.event,
		timestamp: event.timestamp,
		properties: {
			...properties,
			...referralProperties(),
			// PostHog needs both host and user agent to ingest cookieless events.
			...(choice === 'denied' ? { $raw_user_agent: navigator.userAgent } : {}),
			$host: window.location.host,
			$pathname: pathname,
			$current_url: `${window.location.origin}${pathname}`,
			$process_person_profile: false,
		},
	}
}

export function startBrowserAnalytics(savedChoice: AnalyticsChoice): void {
	if (initialized) {
		if (savedChoice !== choice) applyAnalyticsChoice(savedChoice)
		return
	}
	choice = savedChoice
	const analyticsKey = process.env.NEXT_PUBLIC_POSTHOG_KEY
	if (!analyticsKey) return
	initialized = true
	posthog.init(analyticsKey, {
		api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
		cookieless_mode: 'on_reject',
		consent_persistence_name: ANALYTICS_CHOICE_KEY,
		opt_out_capturing_persistence_type: 'localStorage',
		persistence: 'localStorage+cookie',
		disable_persistence: savedChoice !== 'granted',
		person_profiles: 'never',
		autocapture: false,
		disable_session_recording: true,
		disable_surveys: true,
		disable_conversations: true,
		advanced_disable_flags: true,
		capture_exceptions: false,
		capture_pageview: false,
		capture_pageleave: false,
		capture_performance: false,
		save_campaign_params: false,
		save_referrer: false,
		before_send: filterBrowserEvent,
	})
	if (savedChoice !== 'granted') clearAnalyticsWindowStorage()
}

function clearAnalyticsWindowStorage(): void {
	const key = process.env.NEXT_PUBLIC_POSTHOG_KEY
	if (!key) return
	try {
		// The SDK clears its main persistence but retains these per-tab keys.
		window.sessionStorage.removeItem(`ph_${key}_window_id`)
		window.sessionStorage.removeItem(`ph_${key}_primary_window_exists`)
	} catch {
		// Storage can be unavailable in restricted browser contexts.
	}
}

export function applyAnalyticsChoice(nextChoice: AnalyticsChoice): void {
	choice = nextChoice
	if (!initialized) return
	posthog.set_config({ disable_persistence: nextChoice !== 'granted' })
	if (nextChoice === 'granted') {
		posthog.opt_in_capturing({ captureEventName: false })
	} else if (nextChoice === 'denied') {
		posthog.opt_out_capturing()
	} else {
		posthog.clear_opt_in_out_capturing()
	}
	if (nextChoice !== 'granted') clearAnalyticsWindowStorage()
}

export function saveAnalyticsChoice(decision: Decision): Decision {
	try {
		// Check storage before enabling optional SDK persistence.
		const storage = window.localStorage
		storage.setItem(
			ANALYTICS_CHOICE_KEY,
			storage.getItem(ANALYTICS_CHOICE_KEY) ?? '',
		)
		applyAnalyticsChoice(decision)
		storage.setItem(ANALYTICS_CHOICE_KEY, decision === 'granted' ? '1' : '0')
	} catch {
		decision = 'denied'
		applyAnalyticsChoice(decision)
	}
	if (initialized)
		posthog.capture(
			decision === 'granted' ? 'cookies_accepted' : 'cookies_declined',
		)
	return decision
}
