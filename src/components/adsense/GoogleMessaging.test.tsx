/** @jest-environment jsdom */
import { act, fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { NextIntlClientProvider } from 'next-intl'
import posthog from 'posthog-js'
import { useEffect } from 'react'
import AppRouterFooter from '@/components/layout/AppRouterFooter'
import CookieBanner from '@/components/postHog/CookieBanner'
import { PHProvider } from '@/components/postHog/PHProvider'
import englishAlerts from '@/messages/en-CA/alerts.json'
import englishLayout from '@/messages/en-CA/layout.json'
import frenchAlerts from '@/messages/fr-CA/alerts.json'
import frenchLayout from '@/messages/fr-CA/layout.json'
import { AdsenseConsent } from './AdsenseConsent'
import ClientAdsense from './ClientAdsense'
import type { TcfApi, TcfData } from './consent'

jest.mock('posthog-js', () => ({
	init: jest.fn(),
	capture: jest.fn(),
	set_config: jest.fn(),
	opt_in_capturing: jest.fn(),
	opt_out_capturing: jest.fn(),
	clear_opt_in_out_capturing: jest.fn(),
}))

jest.mock('next/script', () => ({
	__esModule: true,
	default: function MockScript({
		src,
		onReady,
	}: {
		src: string
		onReady: () => void
	}) {
		useEffect(() => onReady(), [onReady])
		return (
			<span hidden data-testid='script'>
				{src}
			</span>
		)
	},
}))

const capture = jest.spyOn(posthog, 'capture')
const optOut = jest.spyOn(posthog, 'opt_out_capturing')
const optIn = jest.spyOn(posthog, 'opt_in_capturing')
const configure = jest.spyOn(posthog, 'set_config')
type ReadyEvent =
	'CONSENT_API_READY' | 'CONSENT_DATA_READY' | 'CONSENT_MODE_DATA_READY'
type Queued = Partial<Record<ReadyEvent, () => void>> | (() => void)

const outside = {
	cmpStatus: 'loaded',
	gdprApplies: false,
	eventStatus: 'tcloaded',
}
const restricted = {
	...outside,
	gdprApplies: true,
	tcString: 'cmp-decision',
	listenerId: 9,
	purpose: { consents: { 1: false } },
	vendor: { consents: { 755: false } },
}

function setup(french = false, hasApi = true) {
	const queue: Queued[] = []
	const revoke = jest.fn()
	let notify: Parameters<TcfApi>[2] | undefined
	const api = jest.fn(
		(command: string, _version: number, callback: Parameters<TcfApi>[2]) => {
			if (command === 'addEventListener') notify = callback
		},
	)
	const status = {
		analyticsStoragePurposeConsentStatus: 0,
		adStoragePurposeConsentStatus: 3,
		adUserDataPurposeConsentStatus: 3,
		adPersonalizationPurposeConsentStatus: 3,
	}
	Object.assign(window, {
		googlefc: {
			callbackQueue: queue,
			showRevocationMessage: revoke,
			getGoogleConsentModeValues: () => status,
		},
		__tcfapi: hasApi ? api : undefined,
	})
	const locale = french ? 'fr-CA' : 'en-CA'
	const { container, unmount } = render(
		<NextIntlClientProvider
			locale={locale}
			messages={
				french
					? { ...frenchAlerts, ...frenchLayout }
					: { ...englishAlerts, ...englishLayout }
			}
		>
			<AdsenseConsent
				locale={locale}
				googleMessaging
				domainGroupId='11111111-2222-3333-4444-555555555555'
			>
				<PHProvider>
					<CookieBanner
						privacyHref={french ? '/fr-CA/privacy-policy' : '/privacy-policy'}
					/>
					<AppRouterFooter />
					<ClientAdsense client='ca-pub-123' slot='123' />
				</PHProvider>
			</AdsenseConsent>
		</NextIntlClientProvider>,
	)
	const ready = (name: ReadyEvent) =>
		act(() => {
			for (const item of queue) if (typeof item !== 'function') item[name]?.()
		})
	return {
		container,
		unmount,
		api,
		revoke,
		queue,
		ready,
		status,
		signal: (data: TcfData, ok = true) => act(() => notify?.(data, ok)),
		slot: () => container.querySelector('ins.adsbygoogle'),
	}
}

beforeEach(() => {
	jest.clearAllMocks()
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_POSTHOG_KEY: 'test-key',
	})
})

afterEach(() => {
	for (const key of ['googlefc', '__tcfapi', 'adsbygoogle'])
		Reflect.deleteProperty(window, key)
	localStorage.clear()
	sessionStorage.clear()
	jest.restoreAllMocks()
})

it('boots one paused AdSense tag and waits through missing, failed and incomplete signals', () => {
	const { ready, signal, slot } = setup()
	expect(screen.getByTestId('script')).toHaveTextContent(
		'adsbygoogle.js?client=ca-pub-1233437669445756',
	)
	expect(window).toHaveProperty('adsbygoogle.pauseAdRequests', 1)
	ready('CONSENT_API_READY')
	signal(restricted)
	expect(slot()).toBeNull()
	signal(outside, false)
	ready('CONSENT_DATA_READY')
	signal({ ...outside, cmpStatus: 'loading' })
	signal({ ...outside, tcString: 'conflict' })
	signal({ ...restricted, tcString: undefined })
	signal({ ...restricted, eventStatus: 'cmpuishown' })
	expect(screen.queryByRole('region')).toBeNull()
	expect(slot()).toBeNull()
	expect(capture).not.toHaveBeenCalled()
	expect(window).toHaveProperty('adsbygoogle.pauseAdRequests', 1)
})

it('allows Google to evaluate a restricted TC string and reopens its message from the footer', async () => {
	const {
		ready,
		signal,
		slot,
		revoke,
		status,
		queue,
		api,
		unmount,
		container,
	} = setup()
	document.cookie = '__gads=previous; path=/'
	ready('CONSENT_API_READY')
	status.analyticsStoragePurposeConsentStatus = 2
	ready('CONSENT_MODE_DATA_READY')
	signal(restricted)
	ready('CONSENT_DATA_READY')
	expect(screen.queryByRole('region')).toBeNull()
	expect(slot()).toBeInTheDocument()
	expect(document.cookie).not.toContain('__gads=')
	expect(window).toHaveProperty('adsbygoogle.pauseAdRequests', 0)
	expect(optOut).toHaveBeenCalled()
	expect(capture).toHaveBeenCalledWith('$pageview')
	expect(await axe(container)).toHaveNoViolations()
	fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }))
	const callback = queue.at(-1)
	if (typeof callback === 'function') callback()
	expect(revoke).toHaveBeenCalledTimes(1)
	expect(slot()).toBeNull()
	expect(window).toHaveProperty('adsbygoogle.pauseAdRequests', 1)
	unmount()
	expect(api).toHaveBeenLastCalledWith(
		'removeEventListener',
		2,
		expect.any(Function),
		9,
	)
})

it.each([0, 1, 2, 3, 4])(
	'enables PostHog storage only for explicit analytics permission (status %d)',
	(choice) => {
		const { ready, signal, status, slot } = setup()
		ready('CONSENT_DATA_READY')
		signal({
			...restricted,
			purpose: { consents: { 1: true } },
			vendor: { consents: { 755: true } },
		})
		expect(slot()).toBeInTheDocument()
		expect(optIn).not.toHaveBeenCalled()
		status.analyticsStoragePurposeConsentStatus = choice
		ready('CONSENT_MODE_DATA_READY')
		expect(configure).toHaveBeenLastCalledWith({
			disable_persistence: choice !== 1,
		})
		expect(optIn).toHaveBeenCalledTimes(choice === 1 ? 1 : 0)
	},
)

it('offers one localized panel outside TCF with independent choices, a11y and withdrawal', async () => {
	const { ready, signal, slot, container } = setup(true)
	ready('CONSENT_DATA_READY')
	signal(outside)
	expect(screen.getAllByRole('region')).toHaveLength(1)
	expect(
		screen.getByRole('link', {
			name: 'Consultez notre politique de confidentialité',
		}),
	).toHaveAttribute('href', '/fr-CA/privacy-policy')
	expect(slot()).toBeNull()
	expect(await axe(container)).toHaveNoViolations()
	fireEvent.click(
		screen.getByRole('checkbox', { name: 'Témoins publicitaires' }),
	)
	fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mes choix' }))
	expect(slot()).toBeInTheDocument()
	expect(optOut).toHaveBeenCalled()
	expect(screen.queryByRole('region')).toBeNull()
	fireEvent.click(
		screen.getByRole('button', { name: 'Paramètres des témoins' }),
	)
	expect(slot()).toBeNull()
	fireEvent.click(
		screen.getByRole('checkbox', { name: 'Témoins publicitaires' }),
	)
	fireEvent.click(screen.getByRole('checkbox', { name: 'Témoins d’analyse' }))
	fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mes choix' }))
	expect(slot()).toBeNull()
	expect(optIn).toHaveBeenCalled()
	expect(window).toHaveProperty('adsbygoogle.pauseAdRequests', 1)
})

it('remembers a decline and never treats earlier analytics permission as advertising consent', () => {
	localStorage.setItem('rtl_analytics_consent', '1')
	const first = setup()
	first.ready('CONSENT_DATA_READY')
	first.signal(outside)
	expect(first.slot()).toBeNull()
	fireEvent.click(screen.getByRole('button', { name: 'Decline all' }))
	first.unmount()
	const second = setup()
	second.ready('CONSENT_DATA_READY')
	second.signal(outside)
	expect(screen.queryByRole('region')).toBeNull()
	expect(second.slot()).toBeNull()
	fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }))
	fireEvent.click(screen.getByRole('button', { name: 'Allow all' }))
	expect(second.slot()).toBeInTheDocument()
	act(() => {
		localStorage.clear()
		window.dispatchEvent(new StorageEvent('storage', { key: null }))
	})
	expect(second.slot()).toBeNull()
	expect(screen.getByRole('region')).toBeInTheDocument()
})

it('requires explicit non-applicability if Google supplies no TCF API', () => {
	const { ready, status, slot } = setup(false, false)
	ready('CONSENT_DATA_READY')
	status.analyticsStoragePurposeConsentStatus = 4
	ready('CONSENT_MODE_DATA_READY')
	expect(screen.queryByRole('region')).toBeNull()
	status.analyticsStoragePurposeConsentStatus = 3
	ready('CONSENT_MODE_DATA_READY')
	fireEvent.click(screen.getByRole('button', { name: 'Close' }))
	expect(screen.queryByRole('region')).toBeNull()
	expect(slot()).toBeNull()
	expect(optIn).not.toHaveBeenCalled()
})
