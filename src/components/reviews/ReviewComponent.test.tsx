/**
 * @jest-environment jsdom
 */

import { render, screen } from '@/test-utils'
import '@testing-library/jest-dom'
import messages from '@/messages/en-CA/reviews.json'
import ReviewComponent from './ReviewComponent'
import { Review } from '@/util/interfaces/Interfaces'
import { axe, toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)

const review: Review = {
	delete_date: null,
	delete_reason: '',
	deleted_by: [''],
	restore_date: null,
	restore_reason: '',
	restored_by: [''],
	id: 1,
	landlord: 'John Doe',
	country_code: 'US',
	city: 'New York',
	state: 'NY',
	zip: '10001',
	review: 'Great place to live!',
	repair: 5,
	health: 4,
	stability: 5,
	privacy: 4,
	respect: 5,
	date_added: new Date(),
	flagged: false,
	flagged_reason: '',
	admin_approved: true,
	admin_edited: false,
	rent: 2000,
	moderation_reason: null,
	moderator: null,
	number_user_attempts: 0,
	last_user_attempt: new Date(),
	suspicious_reason: null,
}

describe('ReviewComponent', () => {
	const renderReview = () =>
		render(
			<ReviewComponent
				review={review}
				i={1}
				handleReport={jest.fn()}
				handleUserDelete={jest.fn()}
				handleUserEdit={jest.fn()}
			/>,
			{ messages },
		)

	it('links the landlord and city and shows the written review', () => {
		renderReview()
		expect(
			screen.getByRole('link', { name: 'John Doe Read all reviews' }),
		).toHaveAttribute('href', '/landlord/John%20Doe')
		// The mobile and desktop layouts each render a location link.
		const locations = screen.getAllByRole('link', {
			name: 'New York, NY, US, 10001',
		})
		expect(locations).toHaveLength(2)
		for (const location of locations) {
			expect(location).toHaveAttribute('href', '/cities/US/NY/New%20York')
		}
		expect(screen.getByText(review.review)).toBeVisible()
	})

	it('has no a11y violations', async () => {
		const { container } = renderReview()
		const result = await axe(container)
		expect(result).toHaveNoViolations()
	})
})
