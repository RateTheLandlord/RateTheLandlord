/** @jest-environment jsdom */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import type { Review } from '@/util/interfaces/Interfaces'
import EditReviewModal from './EditReviewModal'

jest.mock('@auth0/nextjs-auth0/client', () => ({
	useUser: () => ({ user: { admin_id: 'moderator' } }),
}))

const originalFetch = globalThis.fetch
afterEach(() => {
	globalThis.fetch = originalFetch
})
const review: Review = {
	id: 42,
	landlord: 'Example',
	country_code: 'CA',
	city: 'Toronto',
	state: 'ONTARIO',
	zip: 'M5V3A8',
	review: 'Original review',
	rent: 0,
	repair: 4,
	health: 4,
	stability: 5,
	privacy: 3,
	respect: 5,
	date_added: new Date(),
	flagged: true,
	flagged_reason: 'Check',
	admin_approved: false,
	admin_edited: false,
	moderator: ['Earlier moderator'],
	moderation_reason: null,
	suspicious_reason: 'Existing reason',
	delete_date: null,
	delete_reason: null,
	deleted_by: null,
	restore_date: null,
	restore_reason: null,
	restored_by: null,
}

it('retains moderator controls and country-specific fields with no a11y violations', async () => {
	const user = userEvent.setup()
	render(<EditReviewModal selectedReview={review} onClose={jest.fn()} />)
	expect(screen.getByText('Earlier moderator')).toBeVisible()
	for (const name of [
		'Landlord',
		'City',
		'Postal Code / ZIP',
		'Moderation Reason',
	]) {
		expect(screen.getByRole('textbox', { name })).toBeRequired()
	}
	expect(screen.getByRole('spinbutton', { name: 'Rent' })).toHaveValue(0)
	expect(await axe(document.body)).toHaveNoViolations()
	await user.selectOptions(
		screen.getByRole('combobox', { name: 'Country' }),
		'IE',
	)
	expect(screen.queryByLabelText('Postal Code / ZIP')).not.toBeInTheDocument()
	await user.selectOptions(
		screen.getByRole('combobox', { name: 'Country' }),
		'US',
	)
	await user.selectOptions(
		screen.getByRole('combobox', { name: 'Province / State' }),
		'OREGON',
	)
	const postal = screen.getByLabelText('Postal Code / ZIP')
	expect(postal).toHaveValue('')
	const submit = screen.getByRole('button', { name: 'Submit' })
	expect(submit).toBeDisabled()
	await user.type(postal, '97201')
	expect(submit).toBeEnabled()
})

it('submits the edited fields with moderator approval, attribution and earlier history', async () => {
	const user = userEvent.setup()
	const fetcher = jest
		.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
		.mockResolvedValue({
			ok: true,
			json: () => Promise.resolve({ success: true }),
		} as Response)
	globalThis.fetch = fetcher
	const close = jest.fn()
	render(<EditReviewModal selectedReview={review} onClose={close} />)
	await user.selectOptions(
		screen.getByRole('combobox', { name: 'Country' }),
		'IE',
	)
	const submit = screen.getByRole('button', { name: 'Submit' })
	expect(submit).toBeDisabled()
	await user.selectOptions(
		screen.getByRole('combobox', { name: 'Province / State' }),
		'CARLOW',
	)
	const text = screen.getByTestId('edit-review-modal-1')
	expect(text).toHaveValue(review.review)
	await user.clear(text)
	expect(text).toHaveValue('')
	await user.type(
		screen.getByTestId('create-review-form-moderation-reason-1'),
		' Corrected ',
	)
	await user.click(submit)
	await waitFor(() => expect(close).toHaveBeenCalledTimes(1))
	expect(fetcher.mock.calls[0][0]).toBe('/api/review/edit-review')
	expect(JSON.parse(fetcher.mock.calls[0][1]?.body as string)).toMatchObject({
		country_code: 'IE',
		state: 'CARLOW',
		zip: '',
		review: '',
		rent: 0,
		moderation_reason: 'Corrected',
		moderator: [expect.stringMatching(/^moderator on /), 'Earlier moderator'],
		admin_approved: true,
		admin_edited: true,
		flagged: false,
		suspicious_reason: review.suspicious_reason,
	})
})
