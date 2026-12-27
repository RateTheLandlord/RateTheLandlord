/** @jest-environment jsdom */
import posthog, { type CaptureResult } from 'posthog-js'
import {
	ANALYTICS_CHOICE_KEY,
	applyAnalyticsChoice,
	readAnalyticsChoice,
	saveAnalyticsChoice,
	startBrowserAnalytics,
} from './browserAnalytics'

const events: CaptureResult[] = []

beforeAll(() => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_POSTHOG_KEY: 'phc_test',
		NEXT_PUBLIC_POSTHOG_HOST: 'https://analytics.invalid',
	})
	// Run the real SDK and inspect its filtered payload before any transport.
	const init = posthog.init.bind(posthog)
	jest.spyOn(posthog, 'init').mockImplementation((key, config) => {
		const filter = config?.before_send
		if (typeof filter !== 'function')
			throw new Error('Missing analytics filter')
		return init(key, {
			...config,
			opt_out_useragent_filter: true,
			before_send(event) {
				const filtered = filter(event)
				if (filtered) events.push(filtered)
				return null
			},
		})
	})
	startBrowserAnalytics('pending')
})

afterEach(() => {
	events.length = 0
	history.replaceState(null, '', '/')
})

afterAll(() => {
	jest.restoreAllMocks()
	localStorage.clear()
	sessionStorage.clear()
})

it('keeps pending capture off and supplies cookieless inputs on decline and later visits', () => {
	applyAnalyticsChoice('pending')
	posthog.capture('$pageview')
	expect(events).toHaveLength(0)
	history.replaceState(
		null,
		'',
		'/fr-CA/landlord/private-name?code=secret#private',
	)
	saveAnalyticsChoice('denied')
	posthog.capture('$pageview')
	startBrowserAnalytics(readAnalyticsChoice())
	posthog.capture('reviews_search_completed', {
		result_count: 4,
		review: 'private review',
		user_code: 'secret',
	})
	expect(events.map((event) => event.event)).toEqual([
		'cookies_declined',
		'$pageview',
		'reviews_search_completed',
	])
	for (const event of events) {
		expect(event.properties).toMatchObject({
			distinct_id: '$posthog_cookieless',
			$raw_user_agent: navigator.userAgent,
			$host: 'localhost',
			$pathname: '/fr-CA/landlord',
			$current_url: 'http://localhost/fr-CA/landlord',
			$process_person_profile: false,
		})
		expect(event.properties.$device_id).toBeFalsy()
		expect(event.properties.$session_id).toBeFalsy()
		expect(event.properties.$window_id).toBeFalsy()
		expect(JSON.stringify(event)).not.toMatch(/secret|private/)
	}
	expect(localStorage.getItem(ANALYTICS_CHOICE_KEY)).toBe('0')
})

it('reduces referral and page details for opt-ins and restores cookieless fields on withdrawal', () => {
	jest
		.spyOn(document, 'referrer', 'get')
		.mockReturnValue('https://private.www.google.ca/search?q=secret#private')
	history.replaceState(null, '', '/reviews?query=secret')
	saveAnalyticsChoice('granted')
	posthog.capture('$pageview')
	const page = events.find((e) => e.event === '$pageview')
	expect(page?.properties).toMatchObject({
		$host: 'localhost',
		$pathname: '/reviews',
		$referring_domain: 'google.ca',
		$referrer: 'https://google.ca/',
	})
	expect(page?.properties).not.toHaveProperty('$raw_user_agent')
	expect(JSON.stringify(page)).not.toMatch(/secret|private/)
	saveAnalyticsChoice('denied')
	expect(events.at(-1)?.properties).toMatchObject({
		distinct_id: '$posthog_cookieless',
		$raw_user_agent: navigator.userAgent,
		$host: 'localhost',
	})
})

it.each([
	'https://private.example.org/path',
	'https://notgoogle.com',
	'https://google.com.private.example',
	'http://localhost/landlord/private',
	'file:///private',
	'invalid',
])(
	'omits unrecognized, local or invalid referral details for %s',
	(referrer) => {
		jest.spyOn(document, 'referrer', 'get').mockReturnValue(referrer)
		applyAnalyticsChoice('denied')
		history.replaceState(null, '', '/private')
		posthog.capture('$pageview', {
			$referrer: 'secret',
			$referring_domain: 'secret',
			$pathname: '/private',
		})
		expect(events[0].properties.$pathname).toBe('/other')
		expect(events[0].properties).not.toHaveProperty('$referring_domain')
		expect(events[0].properties).not.toHaveProperty('$referrer')
	},
)
