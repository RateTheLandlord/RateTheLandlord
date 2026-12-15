/** @jest-environment jsdom */
import { act, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { useEffect } from 'react'
import { AdsenseConsent } from './AdsenseConsent'
import ClientAdsense from './ClientAdsense'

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
		return <span hidden data-testid={src} />
	},
}))

const path = '/1234567/rtl_limited'
const tag = 'https://pagead2.googlesyndication.com/tag/js/gpt.js'
const outsideTcf = {
	cmpStatus: 'loaded',
	gdprApplies: false,
	eventStatus: 'useractioncomplete',
}

function setup(unit = path) {
	const cmp = {
		hasResponse: true,
		regulations: { gdprApplies: false },
		consent: { marketing: false, statistics: false, method: 'explicit' },
		renew: jest.fn(),
	}
	let notify: (data: object, success: boolean) => void
	const slot = { addService: jest.fn() }
	const service = { setPrivacySettings: jest.fn() }
	const gpt = {
		cmd: [] as (() => void)[],
		enableServices: jest.fn(),
		pubads: () => service,
		defineSlot: jest.fn(() => slot),
		display: jest.fn<void, [string]>(),
		destroySlots: jest.fn(),
	}
	Object.assign(window, {
		Cookiebot: cmp,
		__tcfapi: (command: string, _version: number, callback: typeof notify) => {
			if (command === 'addEventListener') notify = callback
		},
		googletag: gpt,
	})
	const width = jest
		.spyOn(Element.prototype, 'clientWidth', 'get')
		.mockReturnValue(468)
	const { container, unmount } = render(
		<AdsenseConsent
			locale='en-CA'
			domainGroupId='11111111-2222-3333-4444-555555555555'
			limitedAdUnitPath={unit}
		>
			<ClientAdsense client='ca-pub-123' slot='123' />
		</AdsenseConsent>,
	)
	return {
		cmp,
		gpt,
		service,
		slot,
		container,
		unmount,
		width,
		signal: (data: object = outsideTcf, success = true) =>
			act(() => notify(data, success)),
		ready: () =>
			act(() => {
				gpt.cmd.splice(0).forEach((command) => command())
			}),
	}
}

afterEach(() => {
	for (const key of ['Cookiebot', '__tcfapi', 'googletag', 'adsbygoogle']) {
		Reflect.deleteProperty(window, key)
	}
	jest.restoreAllMocks()
})

it.each(['useractioncomplete', 'cmpuishown'])(
	'requests only Limited Ads for a confirmed decline (%s) and passes a11y',
	async (eventStatus) => {
		const { signal, ready, gpt, service, slot, container } = setup()
		document.cookie = '__gpi=old; path=/'
		signal({ ...outsideTcf, eventStatus })
		expect(document.cookie).not.toContain('__gpi=')
		expect(screen.getByTestId(tag)).toBeInTheDocument()
		expect(gpt.defineSlot).not.toHaveBeenCalled()
		ready()
		expect(service.setPrivacySettings).toHaveBeenCalledWith({
			limitedAds: true,
		})
		expect(service.setPrivacySettings.mock.invocationCallOrder[0]).toBeLessThan(
			gpt.enableServices.mock.invocationCallOrder[0],
		)
		expect(gpt.enableServices.mock.invocationCallOrder[0]).toBeLessThan(
			gpt.defineSlot.mock.invocationCallOrder[0],
		)
		const id = gpt.display.mock.calls[0][0]
		expect(gpt.defineSlot).toHaveBeenCalledWith(path, [468, 60], id)
		expect(slot.addService).toHaveBeenCalledWith(service)
		expect(document.getElementById(id)).toBeInTheDocument()
		expect(window).not.toHaveProperty('adsbygoogle')
		expect(await axe(container)).toHaveNoViolations()
		signal()
		expect(gpt.display).toHaveBeenCalledTimes(1)
		act(() => {
			window.dispatchEvent(new Event('CookiebotOnDialogDisplay'))
		})
		expect(gpt.destroySlots).toHaveBeenCalledWith([slot])
	},
)

it('ignores late script readiness if settings reopen', () => {
	const { signal, ready, gpt } = setup()
	signal()
	act(() => {
		window.dispatchEvent(new Event('CookiebotOnDialogDisplay'))
	})
	ready()
	expect(gpt.display).not.toHaveBeenCalled()
})

it('uses a mobile size that fits the slot and destroys it on navigation', () => {
	const { signal, ready, width, gpt, slot, unmount } = setup()
	width.mockReturnValue(320)
	signal()
	ready()
	expect(gpt.defineSlot).toHaveBeenCalledWith(
		path,
		[320, 100],
		expect.any(String),
	)
	unmount()
	expect(gpt.destroySlots).toHaveBeenCalledWith([slot])
})

it('keeps both tags off for implied, pending, failed or conflicting decisions', () => {
	const { cmp, signal, gpt } = setup()
	cmp.hasResponse = false
	signal()
	cmp.hasResponse = true
	cmp.consent.method = 'implied'
	signal()
	cmp.consent.method = 'explicit'
	signal(outsideTcf, false)
	signal({ ...outsideTcf, cmpStatus: 'loading' })
	signal({ ...outsideTcf, eventStatus: undefined })
	signal({ ...outsideTcf, tcString: 'conflict' })
	signal({ ...outsideTcf, gdprApplies: true })
	cmp.regulations.gdprApplies = true
	signal()
	expect(gpt.cmd).toHaveLength(0)
	expect(window).not.toHaveProperty('adsbygoogle')
})

it('does not accept an AdSense slot ID as an Ad Manager path', () => {
	const { signal, gpt } = setup('2964662882')
	signal()
	expect(gpt.cmd).toHaveLength(0)
	expect(window).not.toHaveProperty('adsbygoogle')
})

it('uses the original AdSense slot when Marketing is granted', () => {
	const { signal, cmp, gpt } = setup()
	cmp.consent.marketing = true
	signal()
	expect(gpt.cmd).toHaveLength(0)
	expect(window).toHaveProperty('adsbygoogle', [{}])
})
