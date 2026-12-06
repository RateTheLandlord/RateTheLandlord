/** @jest-environment jsdom */
import { Message } from '@/lib/review/types/Responses'
import englishReviews from '@/messages/en-CA/reviews.json'
import type { UserReview } from '@/util/interfaces/Interfaces'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { NextIntlClientProvider } from 'next-intl'
import UserRemoveReviewModal from './UserRemoveReviewModal'

const mockExecuteRecaptcha = jest.fn().mockResolvedValue('verification-token')
jest.mock('next-recaptcha-v3', () => ({
	useReCaptcha: () => ({ executeRecaptcha: mockExecuteRecaptcha }),
}))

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

it('allows a verified removal after earlier attempts and has no a11y violations', async () => {
	const success = {
		ok: true,
		json: () => Promise.resolve({ success: true, message: Message.SUCCESS }),
	} as Response
	const retry = {
		ok: true,
		json: () =>
			Promise.resolve({ success: false, message: Message.RATE_LIMIT }),
	} as Response
	const fetcher = jest
		.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
		.mockResolvedValue(success)
		.mockResolvedValueOnce(retry)
	globalThis.fetch = fetcher
	const onClose = jest.fn()
	const user = userEvent.setup()
	render(
		<NextIntlClientProvider locale='en-CA' messages={englishReviews}>
			<UserRemoveReviewModal selectedReview={review} onClose={onClose} />
		</NextIntlClientProvider>,
	)
	expect(await axe(document.body)).toHaveNoViolations()

	await user.type(
		screen.getByLabelText(englishReviews['user-delete']['user-code']),
		'original-code',
	)
	await user.click(screen.getByText(englishReviews['user-delete'].submit))

	await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
	expect(mockExecuteRecaptcha).toHaveBeenCalledWith('review_code_retry')
	expect(fetcher).toHaveBeenNthCalledWith(2, '/api/user-update/delete', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			id: 1,
			user_code: 'original-code',
			captchaToken: 'verification-token',
		}),
	})
})
