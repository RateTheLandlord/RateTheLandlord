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

describe('Cookiebot without a GDPR consent string', () => {
	const outsideTcf = {
		cmpStatus: 'loaded',
		gdprApplies: false,
		eventStatus: 'useractioncomplete',
	}

	async function setup() {
		let notify: Listener | undefined
		const cmp = {
			hasResponse: true,
			regulations: { gdprApplies: false },
			consent: { marketing: true, statistics: false, method: 'explicit' },
			renew: jest.fn(),
		}
		Object.assign(window, {
			Cookiebot: cmp,
			__tcfapi: (command: string, _version: number, callback: Listener) => {
				if (command === 'addEventListener') notify = callback
			},
		})
		const { default: Ads, AD_UNITS } = await import('./Adsense')
		const { container } = render(
			<AdsenseConsent locale='en-CA' domainGroupId={domainGroupId}>
				<Ads slot={AD_UNITS.HOMEPAGE} />
			</AdsenseConsent>,
		)
		return {
			container,
			cmp,
			slot: () => container.querySelector('ins.adsbygoogle'),
			signal: (data: object, ok = true) => act(() => notify?.(data, ok)),
		}
	}

	it('waits for explicit Marketing consent independently of Statistics', async () => {
		const { cmp, slot, signal } = await setup()
		cmp.hasResponse = false
		signal({ ...outsideTcf, eventStatus: 'cmpuishown' })
		expect(slot()).toBeNull()
		cmp.hasResponse = true
		cmp.consent.method = 'implied'
		signal(outsideTcf)
		expect(slot()).toBeNull()
		cmp.consent.method = 'explicit'
		cmp.consent.marketing = false
		cmp.consent.statistics = true
		document.cookie = '__gads=previous; path=/'
		signal(outsideTcf)
		expect(document.cookie).not.toContain('__gads=')
		expect(screen.queryByTestId('adsense-script')).not.toBeInTheDocument()
		expect(window).not.toHaveProperty('adsbygoogle')
		cmp.consent.marketing = true
		cmp.consent.statistics = false
		signal(outsideTcf)
		expect(slot()).toBeInTheDocument()
		expect(window).toHaveProperty('adsbygoogle', [{}])
	})

	it('keeps a saved decline without a TC string off AdSense on return visits', async () => {
		const { cmp, signal, slot } = await setup()
		cmp.consent.marketing = false
		signal({ ...outsideTcf, eventStatus: 'cmpuishown' })
		act(() => {
			window.dispatchEvent(new Event('CookiebotOnConsentReady'))
		})
		expect(screen.queryByTestId('adsense-script')).not.toBeInTheDocument()
		expect(slot()).toBeNull()
		expect(window).not.toHaveProperty('adsbygoogle')
	})

	it('waits for consistent region signals before passing a restricted TC string to AdSense', async () => {
		const { cmp, signal, slot } = await setup()
		cmp.consent.marketing = false
		const restricted = {
			...outsideTcf,
			gdprApplies: true,
			tcString: 'restricted-by-cmp',
			purpose: { consents: { 1: false } },
			vendor: { consents: { 755: false } },
		}
		signal(restricted)
		expect(screen.queryByTestId('adsense-script')).not.toBeInTheDocument()
		expect(window).not.toHaveProperty('adsbygoogle')
		cmp.regulations.gdprApplies = true
		signal(restricted)
		expect(slot()).toBeInTheDocument()
		expect(window).toHaveProperty('adsbygoogle', [{}])
	})

	it('honours saved Marketing consent on reload and pauses when settings open', async () => {
		const { slot, signal } = await setup()
		const saved = { ...outsideTcf, eventStatus: 'cmpuishown' }
		signal(saved)
		expect(slot()).toBeInTheDocument()
		act(() => {
			window.dispatchEvent(new Event('CookiebotOnDialogDisplay'))
		})
		signal(saved)
		expect(slot()).toBeNull()
	})

	it('passes a11y checks with a slot enabled by Marketing consent', async () => {
		const { container, signal, slot } = await setup()
		signal(outsideTcf)
		expect(slot()).toBeInTheDocument()
		expect(await axe(container)).toHaveNoViolations()
	})

	it('keeps ads off for failed, pending or conflicting signals', async () => {
		const { cmp, signal } = await setup()
		signal(outsideTcf, false)
		signal({ ...outsideTcf, cmpStatus: 'loading' })
		signal({ ...outsideTcf, gdprApplies: undefined })
		signal({ ...outsideTcf, gdprApplies: true })
		signal({ ...outsideTcf, tcString: 'conflicting-signal' })
		cmp.regulations.gdprApplies = true
		signal(outsideTcf)
		expect(screen.queryByTestId('adsense-script')).not.toBeInTheDocument()
		expect(window).not.toHaveProperty('adsbygoogle')
	})
})
