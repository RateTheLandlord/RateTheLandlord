/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { NextIntlClientProvider } from 'next-intl'
import englishAbout from '@/messages/en-CA/about.json'
import englishReviews from '@/messages/en-CA/reviews.json'
import frenchAbout from '@/messages/fr-CA/about.json'
import frenchReviews from '@/messages/fr-CA/reviews.json'
import type { UserReview } from '@/util/interfaces/Interfaces'
import UserEditReviewModal from './UserEditReviewModal'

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
