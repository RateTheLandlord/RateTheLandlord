import { createContext } from 'react'
import type { AnalyticsChoice } from '@/components/postHog/browserAnalytics'

export const GOOGLE_VENDOR_ID = 755
export const ADSENSE_SCRIPT =
	'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1233437669445756'

export type RegionalPreferences = { advertising: boolean; analytics: boolean }
export type RegionalChoices = {
	saved: RegionalPreferences | null
	choose: (next: RegionalPreferences) => void
	close: () => void
}

export type ConsentState = {
	canRequestAds: boolean
	managedConsent: boolean
	analyticsChoice: AnalyticsChoice
	openSettings?: () => void
	regionalChoices?: RegionalChoices
}

export const AdsenseConsentContext = createContext<ConsentState>({
	canRequestAds: false,
	managedConsent: false,
	analyticsChoice: 'pending',
})

export type TcfData = {
	cmpStatus?: string
	eventStatus?: string
	gdprApplies?: boolean
	tcString?: string
	listenerId?: number
	purpose?: { consents?: Record<number, boolean> }
	vendor?: { consents?: Record<number, boolean> }
}

export type TcfApi = (
	command: 'addEventListener' | 'removeEventListener',
	version: 2,
	callback: (data: TcfData | undefined, success: boolean) => void,
	listenerId?: number,
) => void

export function removeFirstPartyAdCookies() {
	const labels = window.location.hostname.split('.')
	for (const name of ['__gads', '__gpi', '__eoi']) {
		const expired = `${name}=; Max-Age=0; Path=/`
		document.cookie = expired
		for (let index = 0; index < labels.length - 1; index++) {
			document.cookie = `${expired}; Domain=${labels.slice(index).join('.')}`
		}
	}
}
