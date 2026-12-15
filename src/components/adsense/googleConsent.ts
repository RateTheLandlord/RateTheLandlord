import type { AnalyticsChoice } from '@/components/postHog/browserAnalytics'
import {
	GOOGLE_VENDOR_ID,
	removeFirstPartyAdCookies,
	type ConsentState,
	type RegionalPreferences,
	type TcfApi,
	type TcfData,
} from './consent'

// https://developers.google.com/funding-choices/fc-api-docs
type Callback = () => void
type GoogleCallback =
	| Callback
	| {
			CONSENT_API_READY?: Callback
			CONSENT_DATA_READY?: Callback
			CONSENT_MODE_DATA_READY?: Callback
	  }
type GoogleWindow = Window & {
	googlefc?: {
		callbackQueue?: GoogleCallback[]
		showRevocationMessage?: Callback
		getGoogleConsentModeValues?: () => {
			analyticsStoragePurposeConsentStatus?: number
			adStoragePurposeConsentStatus?: number
			adUserDataPurposeConsentStatus?: number
			adPersonalizationPurposeConsentStatus?: number
		}
	}
	__tcfapi?: TcfApi
	adsbygoogle?: unknown[] & { pauseAdRequests?: 0 | 1 }
}

const PREFERENCES_KEY = 'rtl_regional_consent_v1'

function readPreferences(): RegionalPreferences | null {
	try {
		const raw = localStorage.getItem(PREFERENCES_KEY)
		if (!raw) return null
		const prefs: unknown = JSON.parse(raw)
		if (
			prefs &&
			typeof prefs === 'object' &&
			'advertising' in prefs &&
			typeof prefs.advertising === 'boolean' &&
			'analytics' in prefs &&
			typeof prefs.analytics === 'boolean'
		) {
			return { advertising: prefs.advertising, analytics: prefs.analytics }
		}
	} catch {
		// A new choice is needed if preferences are unavailable or invalid.
	}
	return null
}

export function watchGoogleConsent(update: (state: ConsentState) => void) {
	const browser = window as GoogleWindow
	const fc = (browser.googlefc ??= {})
	const queue = (fc.callbackQueue ??= [])
	let active = true
	let api: TcfApi | undefined
	let listenerId: number | undefined
	let tc: TcfData | undefined
	let dataReady = false
	let outsideConsentMode = false
	let analytics: AnalyticsChoice = 'pending'
	let lastString: string | undefined
	let reopening = false
	let saved = readPreferences()
	let panelOpen = !saved

	function publish(
		canRequestAds: boolean,
		analyticsChoice: AnalyticsChoice,
		controls: Pick<ConsentState, 'openSettings' | 'regionalChoices'> = {},
	) {
		if (!active) return
		browser.adsbygoogle ??= []
		browser.adsbygoogle.pauseAdRequests = canRequestAds ? 0 : 1
		update({
			managedConsent: true,
			canRequestAds,
			analyticsChoice,
			...controls,
		})
	}

	function openGoogleSettings() {
		if (!active) return
		reopening = true
		tc = undefined
		publish(false, 'pending')
		browser.googlefc?.callbackQueue?.push(() => {
			if (active) browser.googlefc?.showRevocationMessage?.()
		})
	}

	function choose(next: RegionalPreferences) {
		if (!active || !isRegional()) return
		try {
			localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next))
		} catch {
			// Keep this choice in memory. A failed write must not leave an old
			// grant behind when the visitor is trying to withdraw it.
			try {
				localStorage.removeItem(PREFERENCES_KEY)
			} catch {
				// Storage may be entirely blocked.
			}
		}
		saved = next
		panelOpen = false
		sync()
	}

	function isRegional() {
		if (!dataReady || lastString) return false
		if (!api) return outsideConsentMode && !browser.__tcfapi
		return (
			tc?.cmpStatus === 'loaded' &&
			tc.gdprApplies === false &&
			!tc.tcString &&
			tc.eventStatus !== 'cmpuishown'
		)
	}

	function regional() {
		if (saved?.advertising === false) removeFirstPartyAdCookies()
		const choice = saved ? (saved.analytics ? 'granted' : 'denied') : 'pending'
		publish(!panelOpen && saved?.advertising === true, choice, {
			openSettings: () => {
				panelOpen = true
				sync()
			},
			regionalChoices: panelOpen
				? {
						saved,
						choose,
						close: () => {
							panelOpen = false
							sync()
						},
					}
				: undefined,
		})
	}

	function sync() {
		if (!active) return
		// Only an explicit regional result can select the local panel.
		// A timeout, a blocked script or a failed callback is inconclusive.
		if (isRegional()) return regional()
		if (
			!dataReady ||
			tc?.cmpStatus !== 'loaded' ||
			tc.eventStatus === 'cmpuishown'
		) {
			return publish(false, 'pending')
		}
		if (
			tc.gdprApplies !== true ||
			!tc.tcString ||
			(tc.eventStatus !== 'tcloaded' &&
				tc.eventStatus !== 'useractioncomplete') ||
			!tc.purpose?.consents ||
			!tc.vendor?.consents
		) {
			return publish(false, 'pending')
		}
		if (!tc.purpose.consents[1] || !tc.vendor.consents[GOOGLE_VENDOR_ID])
			removeFirstPartyAdCookies()
		// Consent mode readiness is a one-time notification. Re-read the new
		// decision in a fresh document after the visitor changes their choices.
		if (lastString && (lastString !== tc.tcString || reopening)) {
			publish(false, 'pending')
			active = false
			window.location.reload()
			return
		}
		lastString = tc.tcString
		// The Google tag reads the actual TC string to select eligible demand.
		// PostHog never takes its permission from the advertising purposes.
		publish(true, analytics, {
			openSettings: browser.googlefc?.showRevocationMessage
				? openGoogleSettings
				: undefined,
		})
	}

	function subscribe() {
		if (!active || api || !browser.__tcfapi) return
		api = browser.__tcfapi
		api('addEventListener', 2, (data, ok) => {
			if (!active) return
			listenerId = data?.listenerId ?? listenerId
			tc = ok ? data : undefined
			if (lastString && tc?.eventStatus === 'cmpuishown') reopening = true
			sync()
		})
	}

	function onStorage(event: StorageEvent) {
		if (event.key !== PREFERENCES_KEY && event.key !== null) return
		saved = readPreferences()
		panelOpen = !saved
		sync()
	}

	publish(false, 'pending')
	window.addEventListener('storage', onStorage)
	queue.push({ CONSENT_API_READY: subscribe })
	queue.push({
		CONSENT_DATA_READY: () => {
			if (!active) return
			dataReady = true
			subscribe()
			sync()
		},
	})
	queue.push({
		CONSENT_MODE_DATA_READY: () => {
			if (!active) return
			const values = browser.googlefc?.getGoogleConsentModeValues?.()
			// Some regions have no TCF API. Require NOT_APPLICABLE (3) for
			// every purpose, never UNKNOWN (0) or NOT_CONFIGURED (4).
			outsideConsentMode = [
				values?.adStoragePurposeConsentStatus,
				values?.adUserDataPurposeConsentStatus,
				values?.adPersonalizationPurposeConsentStatus,
				values?.analyticsStoragePurposeConsentStatus,
			].every((status) => status === 3)
			// ConsentModePurposeStatusEnum.GRANTED = 1. Other values, including
			// NOT_CONFIGURED and NOT_APPLICABLE, never opt visitors into storage.
			analytics =
				values?.analyticsStoragePurposeConsentStatus === 1
					? 'granted'
					: 'denied'
			sync()
		},
	})
	return () => {
		active = false
		window.removeEventListener('storage', onStorage)
		if (listenerId !== undefined)
			api?.('removeEventListener', 2, () => {}, listenerId)
		if (browser.adsbygoogle) browser.adsbygoogle.pauseAdRequests = 1
	}
}
