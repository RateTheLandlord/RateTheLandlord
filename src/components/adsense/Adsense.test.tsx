/** @jest-environment jsdom */
import { act, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { useEffect } from 'react'
import { AdsenseConsent } from './AdsenseConsent'

jest.mock('next/script', () => ({
	__esModule: true,
	default: function MockScript({
		src,
		onReady,
	}: {
		src: string
		onReady?: () => void
	}) {
		useEffect(() => onReady?.(), [onReady])
		return (
			<span
				hidden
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
		const cmp = { hasResponse: false, consent: { marketing }, renew: jest.fn() }
		const tcf = jest.fn(
			(command: string, _version: number, callback: Listener) => {
				if (command === 'addEventListener') notify = callback
			},
		)
		Object.assign(window, { Cookiebot: cmp, __tcfapi: tcf })
		const { default: Ads, AD_UNITS } = await import('./Adsense')
		const { container, unmount } = render(
			<AdsenseConsent locale='en-CA' domainGroupId={domainGroupId}>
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
			consent: { marketing: false },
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
