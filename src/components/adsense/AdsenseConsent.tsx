'use client'

import Script from 'next/script'
import {
	createContext,
	useContext,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react'
import type { AnalyticsChoice } from '@/components/postHog/browserAnalytics'

const GOOGLE_VENDOR_ID = 755
const PUBLISHER_ID = 'ca-pub-1233437669445756'
const CMP_SCRIPT = 'https://consent.cookiebot.com/uc.js'
const MARKETING_SIGNAL = 'cookiebot:marketing'
const DECLINE_SIGNAL = 'cookiebot:declined'
const LIMITED_GPT = 'https://pagead2.googlesyndication.com/tag/js/gpt.js'
type AdMode = 'limited' | 'storage' | 'manual-limited'

type TcfData = {
	cmpStatus?: string
	eventStatus?: string
	gdprApplies?: boolean
	tcString?: string
	listenerId?: number
	purpose?: { consents?: Record<number, boolean> }
	vendor?: { consents?: Record<number, boolean> }
}

type ConsentWindow = Window & {
	Cookiebot?: {
		hasResponse: boolean
		regulations?: { gdprApplies?: boolean }
		consent: {
			marketing: boolean
			statistics: boolean
			method: 'explicit' | 'implied' | null
		}
		renew: () => void
	}
	__tcfapi?: (
		command: 'addEventListener' | 'removeEventListener',
		version: 2,
		callback: (data: TcfData | undefined, success: boolean) => void,
		listenerId?: number,
	) => void
}

const AdsenseConsentContext = createContext<{
	canRequestAdsense: boolean
	limitedAdUnitPath?: string
	cookiebotEnabled: boolean
	analyticsChoice: AnalyticsChoice
	openCookiebotSettings?: () => void
}>({
	canRequestAdsense: false,
	cookiebotEnabled: false,
	analyticsChoice: 'pending',
})

export const useAdsenseConsent = () => useContext(AdsenseConsentContext)

function resolveAdMode(
	data: TcfData,
	marketing: boolean,
	hasLimitedUnit: boolean,
	cookiebotGdpr?: boolean,
): AdMode | null {
	if (data.cmpStatus !== 'loaded') return null
	// Outside GDPR, Cookiebot can report cmpuishown even for a saved choice.
	if (data.gdprApplies === false) {
		if (cookiebotGdpr !== false || data.tcString) return null
		if (marketing === true) return 'storage'
		if (
			data.eventStatus !== 'tcloaded' &&
			data.eventStatus !== 'useractioncomplete' &&
			data.eventStatus !== 'cmpuishown'
		)
			return null
		// AdSense has no TC string here. Only the limited GPT tag can
		// explicitly request Limited Ads for our Ad Manager inventory.
		return marketing === false && hasLimitedUnit ? 'manual-limited' : null
	}
	if (data.gdprApplies !== true || !data.tcString) return null
	if (
		data.eventStatus !== 'tcloaded' &&
		data.eventStatus !== 'useractioncomplete'
	)
		return null
	const purpose = data.purpose?.consents
	const vendor = data.vendor?.consents
	if (!purpose || !vendor) return null
	// AdSense uses the TC string to select an eligible mode. Never request ads
	// if the marketing choice and a storage permission in that string disagree.
	if (purpose[1] && vendor[GOOGLE_VENDOR_ID])
		return marketing ? 'storage' : null
	return 'limited'
}

function removeFirstPartyAdCookies() {
	const labels = window.location.hostname.split('.')
	for (const name of ['__gads', '__gpi', '__eoi']) {
		const expired = `${name}=; Max-Age=0; Path=/`
		document.cookie = expired
		for (let index = 0; index < labels.length - 1; index++) {
			document.cookie = `${expired}; Domain=${labels.slice(index).join('.')}`
		}
	}
}

export function AdsenseConsent({
	children,
	domainGroupId,
	limitedAdUnitPath,
	locale,
}: {
	children: ReactNode
	domainGroupId?: string
	limitedAdUnitPath?: string
	locale: string
}) {
	const [mode, setMode] = useState<AdMode | null>(null)
	const [analyticsChoice, setAnalyticsChoice] =
		useState<AnalyticsChoice>('pending')
	const [settingsReady, setSettingsReady] = useState(false)
	const [adsenseReady, setAdsenseReady] = useState(false)
	const [gptReady, setGptReady] = useState(false)
	const [cmpLoaded, setCmpLoaded] = useState(false)
	const lastSignal = useRef<string | null>(null)
	const hasLimitedUnit = /^\/[1-9]\d*(?:\/[\w.-]+)+$/.test(
		limitedAdUnitPath ?? '',
	)
	const configReady = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(
		domainGroupId ?? '',
	)

	useEffect(() => {
		if (!configReady || !cmpLoaded) return
		const browser = window as ConsentWindow
		let currentApi: ConsentWindow['__tcfapi']
		let listenerId: number | undefined
		let active = true
		let dialogOpen = false
		let lastData: TcfData | undefined

		const syncConsent = () => {
			if (!active) return
			const cmp = browser.Cookiebot
			setSettingsReady(typeof cmp?.renew === 'function')
			const consent =
				cmp?.hasResponse && cmp.consent.method === 'explicit'
					? cmp.consent
					: null
			setAnalyticsChoice(
				consent ? (consent.statistics ? 'granted' : 'denied') : 'pending',
			)
			if (dialogOpen) return
			const next =
				consent && lastData
					? resolveAdMode(
							lastData,
							consent.marketing,
							hasLimitedUnit,
							cmp?.regulations?.gdprApplies,
						)
					: null
			if (next === 'limited' || consent?.marketing === false)
				removeFirstPartyAdCookies()
			const signal = next
				? lastData?.tcString ||
					(next === 'manual-limited' ? DECLINE_SIGNAL : MARKETING_SIGNAL)
				: null
			// Removing a script element doesn't unload its code. Switch tags
			// in a fresh document, even when Cookiebot repeats the event.
			const switchingTags =
				signal !== null &&
				(signal === DECLINE_SIGNAL || lastSignal.current === DECLINE_SIGNAL)
			if (
				lastSignal.current &&
				lastSignal.current !== signal &&
				(switchingTags ||
					lastData?.eventStatus === 'useractioncomplete' ||
					(lastSignal.current === MARKETING_SIGNAL &&
						consent?.marketing === false))
			) {
				active = false
				setMode(null)
				window.location.reload()
				return
			}
			if (signal) lastSignal.current = signal
			setMode(next)
		}
		const subscribe = () => {
			dialogOpen = false
			const api = browser.__tcfapi
			if (api && api !== currentApi) {
				if (currentApi && listenerId !== undefined) {
					currentApi('removeEventListener', 2, () => {}, listenerId)
				}
				currentApi = api
				listenerId = undefined
				api('addEventListener', 2, (data, success) => {
					if (!active || currentApi !== api) return
					listenerId = data?.listenerId ?? listenerId
					lastData = success ? data : undefined
					syncConsent()
				})
			}
			syncConsent()
		}
		const pause = () => {
			dialogOpen = true
			lastData = undefined
			setMode(null)
		}
		window.addEventListener('CookiebotOnConsentReady', subscribe)
		window.addEventListener('CookiebotOnDialogDisplay', pause)
		subscribe()
		return () => {
			active = false
			window.removeEventListener('CookiebotOnConsentReady', subscribe)
			window.removeEventListener('CookiebotOnDialogDisplay', pause)
			if (currentApi && listenerId !== undefined) {
				currentApi('removeEventListener', 2, () => {}, listenerId)
			}
		}
	}, [cmpLoaded, configReady, hasLimitedUnit])

	function openCookiebotSettings() {
		setMode(null)
		;(window as ConsentWindow).Cookiebot?.renew()
	}

	const showAdSense = configReady && (mode === 'storage' || mode === 'limited')
	const showLimitedTag =
		configReady && mode === 'manual-limited' && hasLimitedUnit
	return (
		<AdsenseConsentContext.Provider
			value={{
				canRequestAdsense: showAdSense && adsenseReady,
				limitedAdUnitPath:
					showLimitedTag && gptReady ? limitedAdUnitPath : undefined,
				cookiebotEnabled: configReady,
				analyticsChoice,
				openCookiebotSettings:
					configReady && settingsReady ? openCookiebotSettings : undefined,
			}}
		>
			{configReady && (
				<Script
					id='Cookiebot'
					src={CMP_SCRIPT}
					data-cbid={domainGroupId}
					data-framework='TCF'
					data-widget-enabled='false'
					data-culture={locale === 'fr-CA' ? 'FR' : 'EN'}
					onReady={() => setCmpLoaded(true)}
				/>
			)}
			{showAdSense && (
				<Script
					src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${PUBLISHER_ID}`}
					crossOrigin='anonymous'
					onReady={() => setAdsenseReady(true)}
				/>
			)}
			{showLimitedTag && !gptReady && (
				<Script
					src={LIMITED_GPT}
					onReady={() => {
						if (typeof googletag === 'undefined') return
						googletag.cmd.push(() => {
							googletag.pubads().setPrivacySettings({ limitedAds: true })
							googletag.enableServices()
							setGptReady(true)
						})
					}}
				/>
			)}
			{children}
		</AdsenseConsentContext.Provider>
	)
}
