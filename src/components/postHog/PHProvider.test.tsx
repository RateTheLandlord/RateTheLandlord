/** @jest-environment jsdom */
/* eslint-disable @typescript-eslint/unbound-method */
import { fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import posthog from 'posthog-js'
import { PHProvider, useCookieSettings } from './PHProvider'
import { ANALYTICS_CHOICE_KEY, readAnalyticsChoice } from './browserAnalytics'

jest.mock('posthog-js', () => ({
	init: jest.fn(),
	capture: jest.fn(),
	set_config: jest.fn(),
	opt_in_capturing: jest.fn(),
	opt_out_capturing: jest.fn(),
	clear_opt_in_out_capturing: jest.fn(),
}))

const capture = jest.mocked(posthog.capture)
const start = jest.mocked(posthog.init)
const optOut = jest.mocked(posthog.opt_out_capturing)
const configure = jest.mocked(posthog.set_config)

function SettingsControls() {
	const settings = useCookieSettings()
	return (
		<>
			<button onClick={settings?.show}>Settings</button>
			{settings?.open && (
				<button onClick={() => settings.choose('denied')}>Decline</button>
			)}
		</>
	)
}

afterEach(() => {
	localStorage.clear()
	sessionStorage.clear()
	history.replaceState(null, '', '/')
	jest.restoreAllMocks()
})

it('migrates legacy preferences as analytics-only choices', () => {
	localStorage.setItem('cookie_consent', 'yes')
	expect(readAnalyticsChoice()).toBe('granted')
	expect(localStorage.getItem(ANALYTICS_CHOICE_KEY)).toBe('1')
	expect(localStorage.getItem('cookie_consent')).toBeNull()

	localStorage.clear()
	localStorage.setItem('cookie_consent', 'no')
	expect(readAnalyticsChoice()).toBe('denied')
	expect(localStorage.getItem(ANALYTICS_CHOICE_KEY)).toBe('0')
})

it('starts once, waits for a choice, and enters cookieless mode before capturing the decision', () => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_POSTHOG_KEY: 'test-posthog',
	})
	const { rerender } = render(
		<PHProvider>
			<SettingsControls />
		</PHProvider>,
	)
	rerender(
		<PHProvider>
			<SettingsControls />
		</PHProvider>,
	)
	expect(start).toHaveBeenCalledTimes(1)
	expect(start).toHaveBeenCalledWith(
		'test-posthog',
		expect.objectContaining({
			cookieless_mode: 'on_reject',
			disable_persistence: true,
			disable_session_recording: true,
			person_profiles: 'never',
			save_campaign_params: false,
		}),
	)
	expect(capture).not.toHaveBeenCalled()

	history.replaceState(null, '', '/fr-CA/zips/CA/ON/M4B?code=private#review')
	fireEvent.click(screen.getByRole('button', { name: 'Decline' }))
	expect(optOut.mock.invocationCallOrder[0]).toBeLessThan(
		capture.mock.invocationCallOrder[0],
	)
	expect(capture).toHaveBeenCalledWith('cookies_declined')
	expect(capture).toHaveBeenCalledWith('$pageview')
	const filterBrowserEvent = start.mock.calls[0][1]?.before_send
	if (typeof filterBrowserEvent !== 'function') {
		throw new Error('Expected PostHog to register a browser event filter')
	}
	expect(
		filterBrowserEvent({
			uuid: 'stale',
			event: '$pageview',
			properties: { distinct_id: 'previous-id' },
		}),
	).toBeNull()
	expect(
		filterBrowserEvent({
			uuid: 'test',
			event: '$pageview',
			properties: {
				token: 'test-posthog',
				$cookieless_mode: true,
				$referrer: 'sensitive',
				landlord: 'name',
				result_count: 3,
			},
		}),
	).toEqual({
		uuid: 'test',
		event: '$pageview',
		properties: {
			token: 'test-posthog',
			$cookieless_mode: true,
			$process_person_profile: false,
			$raw_user_agent: navigator.userAgent,
			$host: 'localhost',
			$pathname: '/fr-CA/zips',
			$current_url: 'http://localhost/fr-CA/zips',
			$referrer: '$direct',
			$referring_domain: '$direct',
			result_count: 3,
		},
	})
})

it('passes a11y checks after reopening settings and declining without losing saved review codes', async () => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_POSTHOG_KEY: 'test-posthog',
	})
	localStorage.setItem(ANALYTICS_CHOICE_KEY, '1')
	localStorage.setItem('rtl:42', 'saved-review-code')
	sessionStorage.setItem('ph_test-posthog_window_id', 'analytics-id')
	const { container } = render(
		<PHProvider>
			<SettingsControls />
		</PHProvider>,
	)
	expect(
		screen.queryByRole('button', { name: 'Decline' }),
	).not.toBeInTheDocument()

	fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
	fireEvent.click(screen.getByRole('button', { name: 'Decline' }))
	expect(configure).toHaveBeenLastCalledWith({ disable_persistence: true })
	expect(localStorage.getItem(ANALYTICS_CHOICE_KEY)).toBe('0')
	expect(localStorage.getItem('rtl:42')).toBe('saved-review-code')
	expect(sessionStorage.getItem('ph_test-posthog_window_id')).toBeNull()
	expect(await axe(container)).toHaveNoViolations()
})
