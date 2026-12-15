/** @jest-environment jsdom */
import { act, fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { NextIntlClientProvider } from 'next-intl'
import posthog from 'posthog-js'
import { useEffect } from 'react'
import AppRouterFooter from '@/components/layout/AppRouterFooter'
import CookieBanner from '@/components/postHog/CookieBanner'
import { PHProvider } from '@/components/postHog/PHProvider'
import { ANALYTICS_CHOICE_KEY } from '@/components/postHog/browserAnalytics'
import englishAlerts from '@/messages/en-CA/alerts.json'
import englishLayout from '@/messages/en-CA/layout.json'
import { AdsenseConsent } from './AdsenseConsent'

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
		'data-widget-enabled': widget,
	}: {
		src: string
		onReady?: () => void
		'data-widget-enabled'?: string
	}) {
		useEffect(() => onReady?.(), [onReady])
		return (
			<span
				hidden
				data-widget-enabled={widget}
				data-testid={src.includes('cookiebot') ? 'cmp' : 'adsense-script'}
			/>
		)
	},
}))

type Listener = (data: object, success: boolean) => void
const domainGroupId = '11111111-2222-3333-4444-555555555555'

beforeEach(() => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_ENVIRONMENT: 'production',
	})
})

afterEach(() => {
	Reflect.deleteProperty(window, 'adsbygoogle')
	Reflect.deleteProperty(window, 'Cookiebot')
	Reflect.deleteProperty(window, '__tcfapi')
	localStorage.clear()
	sessionStorage.clear()
	jest.restoreAllMocks()
})

it('leaves ad requests and both scripts idle when no CMP is configured', async () => {
	const { default: Ads, AD_UNITS } = await import('./Adsense')
	const { container } = render(
		<AdsenseConsent locale='en-CA'>
			<Ads slot={AD_UNITS.HOMEPAGE} />
		</AdsenseConsent>,
	)
	expect(screen.queryByTestId('cmp')).not.toBeInTheDocument()
	expect(screen.queryByTestId('adsense-script')).not.toBeInTheDocument()
	expect(container.querySelector('ins.adsbygoogle')).toBeNull()
	expect(window).not.toHaveProperty('adsbygoogle')
})

it.each([true, false])(
	'queues slots only after the CMP resolves the storage choice (%s)',
	async (marketing) => {
		let notify: Listener | undefined
		const cmp = {
			hasResponse: false,
			consent: { marketing, statistics: false, method: 'explicit' },
			renew: jest.fn(),
		}
		const tcf = jest.fn(
			(command: string, _version: number, callback: Listener) => {
				if (command === 'addEventListener') notify = callback
			},
		)
		Object.assign(window, { Cookiebot: cmp, __tcfapi: tcf })
		const { default: Ads, AD_UNITS } = await import('./Adsense')
		const { container, unmount } = render(
			<AdsenseConsent
				locale='en-CA'
				domainGroupId={domainGroupId}
				limitedAdUnitPath='/1234567/rtl_limited'
			>
				<Ads slot={AD_UNITS.HOMEPAGE} />
			</AdsenseConsent>,
		)

		const signal = {
			cmpStatus: 'loaded',
			gdprApplies: true,
			eventStatus: 'tcloaded',
			tcString: 'resolved-by-cmp',
			purpose: { consents: { 1: marketing } },
			vendor: { consents: { 755: marketing } },
			listenerId: 8,
		}

		act(() => notify?.(signal, true))
		expect(screen.queryByTestId('adsense-script')).not.toBeInTheDocument()
		expect(window).not.toHaveProperty('adsbygoogle')

		cmp.hasResponse = true
		act(() => notify?.({ ...signal, eventStatus: 'cmpuishown' }, true))
		expect(window).not.toHaveProperty('adsbygoogle')

		act(() => notify?.(signal, true))
		expect(container.querySelector('ins.adsbygoogle')).toHaveAttribute(
			'data-ad-slot',
			AD_UNITS.HOMEPAGE,
		)
		expect(window).toHaveProperty('adsbygoogle', [{}])
		expect(await axe(container)).toHaveNoViolations()

		act(() => {
			window.dispatchEvent(new Event('CookiebotOnDialogDisplay'))
		})
		expect(container.querySelector('ins.adsbygoogle')).toBeNull()
		unmount()
		expect(tcf).toHaveBeenLastCalledWith(
			'removeEventListener',
			2,
			expect.any(Function),
			8,
		)
	},
)

it('keeps slots closed if the marketing decision disagrees with the TC string', async () => {
	let notify: Listener | undefined
	Object.assign(window, {
		Cookiebot: {
			hasResponse: true,
			consent: { marketing: false, statistics: true, method: 'explicit' },
			renew: jest.fn(),
		},
		__tcfapi: (_command: string, _version: number, callback: Listener) => {
			notify = callback
		},
	})
	const { default: Ads, AD_UNITS } = await import('./Adsense')
	render(
		<AdsenseConsent locale='en-CA' domainGroupId={domainGroupId}>
			<Ads slot={AD_UNITS.HOMEPAGE} />
		</AdsenseConsent>,
	)
	act(() =>
		notify?.(
			{
				cmpStatus: 'loaded',
				gdprApplies: true,
				eventStatus: 'useractioncomplete',
				tcString: 'conflicting-signal',
				purpose: { consents: { 1: true } },
				vendor: { consents: { 755: true } },
			},
			true,
		),
	)
	expect(screen.queryByTestId('adsense-script')).not.toBeInTheDocument()
	expect(window).not.toHaveProperty('adsbygoogle')
})

it('keeps the footer as the only Cookiebot control and applies Statistics independently (a11y)', async () => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_POSTHOG_KEY: 'test-posthog',
	})
	const capture = jest.spyOn(posthog, 'capture')
	const configure = jest.spyOn(posthog, 'set_config')
	const optOut = jest.spyOn(posthog, 'opt_out_capturing')
	localStorage.setItem(ANALYTICS_CHOICE_KEY, '1')
	localStorage.setItem('rtl:42', 'saved-review-code')
	let notify: Listener | undefined
	const cmp = {
		hasResponse: true,
		consent: { statistics: true, marketing: true, method: 'implied' },
		renew: jest.fn(),
	}
	const notifyConsent = () => {
		act(() => {
			window.dispatchEvent(new Event('CookiebotOnConsentReady'))
		})
	}
	const { default: Ads, AD_UNITS } = await import('./Adsense')
	render(
		<NextIntlClientProvider
			locale='en-CA'
			messages={{ ...englishAlerts, ...englishLayout }}
		>
			<AdsenseConsent locale='en-CA' domainGroupId={domainGroupId}>
				<PHProvider>
					<CookieBanner privacyHref='/privacy-policy' />
					<AppRouterFooter />
					<Ads slot={AD_UNITS.HOMEPAGE} />
				</PHProvider>
			</AdsenseConsent>
		</NextIntlClientProvider>,
	)
	expect(screen.queryByRole('region')).not.toBeInTheDocument()
	expect(capture).not.toHaveBeenCalled()
	expect(configure).toHaveBeenLastCalledWith({
		disable_persistence: true,
	})

	Object.assign(window, {
		Cookiebot: cmp,
		__tcfapi: (command: string, _version: number, callback: Listener) => {
			if (command === 'addEventListener') notify = callback
		},
	})
	notifyConsent()
	expect(screen.getByTestId('cmp')).toHaveAttribute(
		'data-widget-enabled',
		'false',
	)
	act(() =>
		notify?.(
			{
				cmpStatus: 'loaded',
				gdprApplies: true,
				eventStatus: 'tcloaded',
				tcString: 'resolved-by-cmp',
				purpose: { consents: { 1: true } },
				vendor: { consents: { 755: true } },
			},
			true,
		),
	)
	expect(capture).not.toHaveBeenCalled()
	expect(screen.queryByTestId('adsense-script')).not.toBeInTheDocument()
	const settings = screen.getByRole('button', { name: 'Cookie settings' })
	expect(await axe(settings)).toHaveNoViolations()
	fireEvent.click(settings)
	expect(cmp.renew).toHaveBeenCalledTimes(1)
	expect(screen.getAllByRole('button')).toEqual([settings])

	cmp.consent.method = 'explicit'
	cmp.consent.statistics = false
	notifyConsent()
	expect(screen.getByTestId('adsense-script')).toBeInTheDocument()
	expect(optOut).toHaveBeenCalled()
	expect(capture).toHaveBeenCalledWith('$pageview')

	cmp.consent.statistics = true
	notifyConsent()
	expect(configure).toHaveBeenLastCalledWith({
		disable_persistence: false,
	})
	sessionStorage.setItem('ph_test-posthog_window_id', 'analytics-id')

	cmp.consent.statistics = false
	notifyConsent()
	expect(configure).toHaveBeenLastCalledWith({
		disable_persistence: true,
	})
	expect(sessionStorage.getItem('ph_test-posthog_window_id')).toBeNull()
	expect(localStorage.getItem('rtl:42')).toBe('saved-review-code')
	expect(screen.queryByRole('region')).not.toBeInTheDocument()
})
