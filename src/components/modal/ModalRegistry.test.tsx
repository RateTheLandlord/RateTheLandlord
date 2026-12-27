/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { modalRegistry } from './ModalRegistry'

it.each(['restoreReview', 'deleteNow'] as const)(
	'opens %s with the limited moderation record without a11y violations',
	async (name) => {
		const Modal = modalRegistry[name]
		render(
			<Modal
				selectedReview={{
					id: 8,
					landlord: 'Owner',
					review: 'A review',
					admin_approved: null,
					delete_date: '2027-01-01',
					delete_reason: null,
					restore_reason: null,
					restored_by: ['Previous moderator'],
				}}
				onClose={jest.fn()}
			/>,
		)
		expect(screen.getByText('Previous moderator')).toBeInTheDocument()
		expect(screen.getByText('Review: A review')).toBeInTheDocument()
		expect(await axe(document.body)).toHaveNoViolations()
	},
)
