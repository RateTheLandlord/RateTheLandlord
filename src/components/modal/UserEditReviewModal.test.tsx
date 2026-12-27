/** @jest-environment jsdom */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { NextIntlClientProvider } from 'next-intl'
import englishAbout from '@/messages/en-CA/about.json'
import englishReviews from '@/messages/en-CA/reviews.json'
import frenchAbout from '@/messages/fr-CA/about.json'
import frenchReviews from '@/messages/fr-CA/reviews.json'
import type { UserReview } from '@/util/interfaces/Interfaces'
import {
	Message,
	type UserUpdateReviewResponse,
} from '@/lib/review/types/Responses'
import { REVIEW_TEXT_LIMIT } from '@/lib/review/submission'
import UserEditReviewModal from './UserEditReviewModal'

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

it.each([
	['en-CA', { ...englishAbout, ...englishReviews }, '/privacy-policy'],
	['fr-CA', { ...frenchAbout, ...frenchReviews }, '/fr-CA/privacy-policy'],
] as const)(
	'shows the moderation notice before saving with no a11y violations in %s',
	async (locale, messages, href) => {
		render(
			<NextIntlClientProvider locale={locale} messages={messages}>
				<UserEditReviewModal selectedReview={review} onClose={jest.fn()} />
			</NextIntlClientProvider>,
		)

		expect(
			screen.getByText(messages['user-edit']['location-readonly']),
		).toBeVisible()
		for (const value of ['Canada', review.city, review.state, review.zip]) {
			expect(screen.getByText(value).tagName).toBe('DD')
		}
		expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
		const labels = messages['user-edit']
		const landlord = screen.getByRole('textbox', { name: labels.landlord })
		expect(landlord).toBeRequired()
		expect(landlord).toHaveAttribute('maxlength', '150')
		const rent = screen.getByRole('spinbutton', { name: labels.rent })
		expect(rent).not.toBeRequired()
		expect(rent).toHaveAttribute('min', '0')
		expect(
			screen.getByRole('textbox', { name: labels.review }),
		).toHaveAttribute('maxlength', String(REVIEW_TEXT_LIMIT))
		expect(
			screen.getByRole('textbox', { name: labels['user-code'] }),
		).toBeRequired()
		const notice = screen.getByText(/OpenAI/)
		const save = screen.getByText(messages['user-edit'].submit)
		expect(notice.compareDocumentPosition(save)).toBe(
			Node.DOCUMENT_POSITION_FOLLOWING,
		)
		expect(
			screen.getByRole('link', {
				name: messages.about.moderation['privacy-policy-link'],
			}),
		).toHaveAttribute('href', href)
		expect(await axe(document.body)).toHaveNoViolations()
	},
)

it('keeps the edit open after failed verification and accepts a verified retry', async () => {
	const response = (body: UserUpdateReviewResponse) =>
		({
			ok: true,
			json: () => Promise.resolve(body),
		}) as Response
	const success = response({ success: true, message: Message.SUCCESS })
	const retry = response({ success: false, message: Message.RATE_LIMIT })
	const fetcher = jest
		.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
		.mockResolvedValue(success)
		.mockResolvedValueOnce(retry)
		.mockResolvedValueOnce(
			response({ success: false, message: Message.VERIFICATION_FAILED }),
		)
		.mockResolvedValueOnce(retry)
	globalThis.fetch = fetcher
	const onClose = jest.fn()
	const user = userEvent.setup()
	render(
		<NextIntlClientProvider
			locale='en-CA'
			messages={{ ...englishAbout, ...englishReviews }}
		>
			<UserEditReviewModal selectedReview={review} onClose={onClose} />
		</NextIntlClientProvider>,
	)

	const code = screen.getByLabelText(englishReviews['user-edit']['user-code'])
	await user.type(code, 'original-code')
	const save = screen.getByText(englishReviews['user-edit'].submit)
	await user.click(save)
	expect(await screen.findByRole('alert')).toHaveTextContent(
		englishReviews['user-code']['verification-failed'],
	)
	expect(onClose).not.toHaveBeenCalled()
	expect(code).toHaveValue('original-code')

	await user.click(save)
	await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
	expect(mockExecuteRecaptcha).toHaveBeenCalledWith('review_code_retry')
	expect(fetcher).toHaveBeenNthCalledWith(4, '/api/user-update/update', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: expect.stringContaining(
			'"captchaToken":"verification-token"',
		) as unknown,
	})
})

it('sends only supported fields while preserving ratings and allowing text and rent to be cleared', async () => {
	const user = userEvent.setup()
	const fetcher = jest
		.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
		.mockResolvedValue({
			ok: true,
			json: () => Promise.resolve({ success: true, message: Message.SUCCESS }),
		} as Response)
	globalThis.fetch = fetcher
	const close = jest.fn()
	const labels = englishReviews['user-edit']
	render(
		<NextIntlClientProvider
			locale='en-CA'
			messages={{ ...englishAbout, ...englishReviews }}
		>
			<UserEditReviewModal
				onClose={close}
				selectedReview={{
					...review,
					rent: 1200,
					health: 2,
					respect: 5,
					moderation_reason: 'internal',
				}}
			/>
		</NextIntlClientProvider>,
	)
	const landlord = screen.getByLabelText(labels.landlord)
	await user.clear(landlord)
	expect(screen.getByText(labels.submit)).toBeDisabled()
	await user.type(landlord, 'New landlord')
	await user.clear(screen.getByLabelText(labels.review))
	await user.clear(screen.getByLabelText(labels.rent))
	expect(screen.getByLabelText(labels.review)).toHaveValue('')
	expect(screen.getByLabelText(labels.rent)).toHaveValue(null)
	await user.type(screen.getByLabelText(labels['user-code']), 'my-code')
	await user.click(screen.getByText(labels.submit))
	await waitFor(() => expect(close).toHaveBeenCalledTimes(1))
	expect(JSON.parse(fetcher.mock.calls[0][1]?.body as string)).toEqual({
		id: 1,
		user_code: 'my-code',
		review: {
			landlord: 'New landlord',
			review: '',
			rent: null,
			repair: 4,
			health: 2,
			stability: 4,
			privacy: 4,
			respect: 5,
		},
	})
})

it('omits the postal field for Ireland', () => {
	render(
		<NextIntlClientProvider
			locale='en-CA'
			messages={{ ...englishAbout, ...englishReviews }}
		>
			<UserEditReviewModal
				onClose={jest.fn()}
				selectedReview={{ ...review, country_code: 'IE', zip: '' }}
			/>
		</NextIntlClientProvider>,
	)
	expect(screen.getByText('Ireland')).toBeVisible()
	expect(
		screen.queryByText(englishReviews['user-edit'].zip),
	).not.toBeInTheDocument()
})
