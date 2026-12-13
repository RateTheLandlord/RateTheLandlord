'use client'

import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import { usePathname } from 'next/navigation'
import { useAdsenseConsent } from '@/components/adsense/AdsenseConsent'
import {
	createContext,
	useContext,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react'
import {
	ANALYTICS_CHOICE_KEY,
	applyAnalyticsChoice,
	readAnalyticsChoice,
	saveAnalyticsChoice,
	startBrowserAnalytics,
	type AnalyticsChoice,
} from './browserAnalytics'

type CookieSettings = {
	open: boolean
	show: () => void
	close: () => void
	choose: (decision: 'granted' | 'denied') => void
}

const CookieSettingsContext = createContext<CookieSettings | null>(null)
export const useCookieSettings = () => useContext(CookieSettingsContext)

export function PHProvider({ children }: { children: ReactNode }) {
	const pathname = usePathname()
	const { cookiebotEnabled, analyticsChoice } = useAdsenseConsent()
	const lastPage = useRef<string | null>(null)
	const [choice, setChoice] = useState<AnalyticsChoice | null>(null)
	const [settingsOpen, setSettingsOpen] = useState(false)
	const [dismissed, setDismissed] = useState(false)

	useEffect(() => {
		if (cookiebotEnabled) {
			startBrowserAnalytics('pending')
			return
		}

		const initialChoice = readAnalyticsChoice()
		startBrowserAnalytics(initialChoice)
		setChoice(initialChoice)
		const syncChoice = (event: StorageEvent) => {
			if (event.key !== ANALYTICS_CHOICE_KEY && event.key !== null) return
			const savedChoice = readAnalyticsChoice()
			applyAnalyticsChoice(savedChoice)
			setChoice(savedChoice)
		}
		window.addEventListener('storage', syncChoice)
		return () => window.removeEventListener('storage', syncChoice)
	}, [cookiebotEnabled])

	useEffect(() => {
		if (!cookiebotEnabled) return
		if (
			analyticsChoice !== 'pending' &&
			analyticsChoice !== readAnalyticsChoice()
		) {
			setChoice(saveAnalyticsChoice(analyticsChoice))
			return
		}
		applyAnalyticsChoice(analyticsChoice)
		setChoice(analyticsChoice)
	}, [cookiebotEnabled, analyticsChoice])

	useEffect(() => {
		if (
			!choice ||
			choice === 'pending' ||
			!pathname ||
			pathname === lastPage.current
		)
			return
		lastPage.current = pathname
		posthog.capture('$pageview')
	}, [choice, pathname])

	return (
		<PostHogProvider client={posthog}>
			<CookieSettingsContext.Provider
				value={
					cookiebotEnabled
						? null
						: {
								open: settingsOpen || (choice === 'pending' && !dismissed),
								show: () => setSettingsOpen(true),
								close: () => {
									setDismissed(true)
									setSettingsOpen(false)
								},
								choose: (decision) => {
									setChoice(saveAnalyticsChoice(decision))
									setSettingsOpen(false)
								},
							}
				}
			>
				{children}
			</CookieSettingsContext.Provider>
		</PostHogProvider>
	)
}
