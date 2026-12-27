/** @jest-environment jsdom */
import englishReviews from '@/messages/en-CA/reviews.json'
import type { UserReview } from '@/util/interfaces/Interfaces'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { NextIntlClientProvider } from 'next-intl'
import ReportModal from './ReportModal'

const mockExecuteRecaptcha = jest.fn().mockResolvedValue('verification-token')
jest.mock('next-recaptcha-v3', () => ({
	useReCaptcha: () => ({ executeRecaptcha: mockExecuteRecaptcha }),
}))

jest.mock('posthog-js', () => ({ capture: jest.fn() }))

const originalFetch = globalThis.fetch

afterEach(() => {
	globalThis.fetch = originalFetch
})

const review: UserReview = {
	id: 1,
	landlord: 'Example landlord',
	country_code: 'CA',
	city: 'Toronto',
	state: 'Ontario',
	zip: 'M5V3A8',
	review: 'A test review.',
	repair: 4,
	health: 4,
	stability: 4,
	privacy: 4,
	respect: 4,
	date_added: new Date(),
	admin_edited: false,
	moderation_reason: null,
	suspicious_reason: null,
}

it('has no a11y violations and sends a token for the reporting action', async () => {
	const fetcher = jest.fn().mockResolvedValue({ ok: true })
	globalThis.fetch = fetcher
	const onClose = jest.fn()
	const user = userEvent.setup()
	render(
		<NextIntlClientProvider locale='en-CA' messages={englishReviews}>
			<ReportModal selectedReview={review} onClose={onClose} />
		</NextIntlClientProvider>,
	)
	expect(await axe(document.body)).toHaveNoViolations()
	await user.click(screen.getByTestId('report-submit-button'))
	await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
	expect(mockExecuteRecaptcha).toHaveBeenCalledWith('report_modal')
	expect(fetcher).toHaveBeenCalledWith('/api/review/flag-review', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			id: 1,
			captchaToken: 'verification-token',
			flagged_reason: 'address',
		}),
	})
})
