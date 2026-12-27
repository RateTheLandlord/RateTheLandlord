/** @jest-environment jsdom */
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { axe } from 'jest-axe'
import Modal from './RestoreReviewModal'

const originalFetch = globalThis.fetch
afterEach(() => {
	globalThis.fetch = originalFetch
})

it('sends a minimal edit-review request with no a11y violations', async () => {
	const request = jest.fn().mockResolvedValue({ ok: true })
	globalThis.fetch = request
	const onClose = jest.fn()
	render(
		<Modal
			onClose={onClose}
			selectedReview={{
				id: 8,
				landlord: 'Example',
				review: 'Text',
				admin_approved: null,
				delete_date: '2027-01-01',
				delete_reason: 'Remove',
				restore_reason: 'Reviewed',
				restored_by: null,
			}}
		/>,
	)
	expect(await axe(document.body)).toHaveNoViolations()
	fireEvent.click(screen.getByRole('button', { name: 'Restore review' }))
	await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
	expect(request).toHaveBeenCalledWith(
		'/api/review/edit-review',
		expect.objectContaining({
			method: 'POST',
			body: JSON.stringify({
				action: 'restore',
				id: 8,
				delete_date: '2027-01-01',
				restore_reason: 'Reviewed',
			}),
		}),
	)
})
