'use client'

import Script from 'next/script'
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { AnalyticsChoice } from '@/components/postHog/browserAnalytics'
import {
	ADSENSE_SCRIPT,
	AdsenseConsentContext,
	GOOGLE_VENDOR_ID,
	removeFirstPartyAdCookies,
	type TcfApi,
	type TcfData,
} from './consent'
import GoogleMessaging from './GoogleMessaging'

const CMP_SCRIPT = 'https://consent.cookiebot.com/uc.js'
const MARKETING_SIGNAL = 'cookiebot:marketing'
type AdMode = 'limited' | 'storage'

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
	__tcfapi?: TcfApi
}

export const useAdsenseConsent = () => useContext(AdsenseConsentContext)

function resolveAdMode(
	data: TcfData,
	marketing: boolean,
	cookiebotGdpr?: boolean,
): AdMode | null {
	if (data.cmpStatus !== 'loaded') return null
	// Outside GDPR, Cookiebot can report cmpuishown even for a saved choice.
	// The AdSense Limited ads setting enables bidding on eligible requests.
	// Without a restricted TC string, a decline cannot use this tag safely.
	if (data.gdprApplies === false) {
		return cookiebotGdpr === false && marketing === true && !data.tcString
			? 'storage'
			: null
	}
	// A TC string from a conflicting region signal cannot establish which
	// serving mode the AdSense tag will use.
	if (data.gdprApplies !== true || cookiebotGdpr === false || !data.tcString)
		return null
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

type ConsentProps = {
	children: ReactNode
	domainGroupId?: string
	locale: string
	googleMessaging?: boolean
}

export function AdsenseConsent(props: ConsentProps) {
	if (props.googleMessaging)
		return <GoogleMessaging>{props.children}</GoogleMessaging>
	return <CookiebotConsent {...props} />
}

function CookiebotConsent({ children, domainGroupId, locale }: ConsentProps) {
	const [mode, setMode] = useState<AdMode | null>(null)
	const [analyticsChoice, setAnalyticsChoice] =
		useState<AnalyticsChoice>('pending')
	const [settingsReady, setSettingsReady] = useState(false)
	const [scriptReady, setScriptReady] = useState(false)
	const [cmpLoaded, setCmpLoaded] = useState(false)
	const lastSignal = useRef<string | null>(null)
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
							cmp?.regulations?.gdprApplies,
						)
					: null
			if (next === 'limited' || consent?.marketing === false)
				removeFirstPartyAdCookies()
			const signal = next ? lastData?.tcString || MARKETING_SIGNAL : null
			if (
				lastSignal.current &&
				lastSignal.current !== signal &&
				(lastData?.eventStatus === 'useractioncomplete' ||
					(lastSignal.current === MARKETING_SIGNAL &&
						consent?.marketing === false))
			) {
				lastSignal.current = null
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
	}, [cmpLoaded, configReady])

	function openSettings() {
		setMode(null)
		;(window as ConsentWindow).Cookiebot?.renew()
	}

	return (
		<AdsenseConsentContext.Provider
			value={{
				canRequestAds: configReady && mode !== null && scriptReady,
				managedConsent: configReady,
				analyticsChoice,
				openSettings: configReady && settingsReady ? openSettings : undefined,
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
			{configReady && mode && (
				<Script
					src={ADSENSE_SCRIPT}
					crossOrigin='anonymous'
					onReady={() => setScriptReady(true)}
				/>
			)}
			{children}
		</AdsenseConsentContext.Provider>
	)
}
