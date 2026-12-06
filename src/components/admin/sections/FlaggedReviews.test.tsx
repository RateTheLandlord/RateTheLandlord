/**
 * @jest-environment jsdom
 */
import type { FlaggedReview } from '@/lib/review/flagged'
import { render, screen, waitFor } from '@/test-utils'
import userEvent from '@testing-library/user-event'
import useSWR from 'swr'
import { axe } from 'jest-axe'
import FlaggedReviews from './FlaggedReviews'

jest.mock('swr')
jest.mock('@/components/ui/Spinner', () => <div>Loading...</div>)

const originalFetch = globalThis.fetch
const queueState = {
	error: undefined,
	isLoading: false,
	isValidating: false,
	mutate: jest.fn(),
}
const flaggedReview: FlaggedReview = {
	id: 7,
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
	date_added: new Date('2026-12-01T12:00:00Z'),
	flagged: true,
	flagged_reason: 'Automated moderation reason',
	admin_approved: null,
	admin_edited: false,
	moderation_reason: null,
	moderator: null,
	delete_date: null,
	delete_reason: null,
	deleted_by: null,
	restore_date: null,
	restore_reason: null,
	restored_by: null,
	suspicious_reason: null,
	report_history: [
		{
			id: 4,
			reason: 'Second reader report',
			reported_at: '2026-12-05T12:00:00Z',
		},
		{
			id: 3,
			reason: 'First reader report',
			reported_at: '2026-12-04T12:00:00Z',
		},
		{
			id: 2,
			reason: 'Reason preserved from before migration',
			reported_at: null,
		},
		{ id: 1, reason: 'Automated moderation reason', reported_at: null },
	],
}

describe('FlaggedReviews', () => {
	beforeEach(() => {
		jest.mocked(useSWR).mockReturnValue({ ...queueState, data: [] })
	})
	afterEach(() => {
		globalThis.fetch = originalFetch
	})

	it('renders', () => {
		render(<FlaggedReviews />)

		expect(screen.getByTestId('flagged-reviews')).toBeInTheDocument()
	})

	it('shows the report history without a11y violations', async () => {
		jest
			.mocked(useSWR)
			.mockReturnValue({ ...queueState, data: [flaggedReview] })
		const { container } = render(<FlaggedReviews />)
		await userEvent.click(screen.getByText('Report history (3)'))
		const result = await axe(container)
		expect(result).toHaveNoViolations()
		expect(screen.getAllByText('Automated moderation reason')).toHaveLength(1)
		expect(screen.getByText('First reader report')).toBeVisible()
		expect(screen.getByText('Second reader report')).toBeVisible()
		expect(
			screen.getByText('Reason preserved from before migration'),
		).toBeVisible()
		expect(screen.getByText('Earlier flag reason')).toBeVisible()
		expect(container.querySelectorAll('time')).toHaveLength(2)
	})

	it('approves the review without submitting its history and clears the last row on refresh', async () => {
		const mutate = jest.fn().mockResolvedValue([])
		jest
			.mocked(useSWR)
			.mockReturnValue({ ...queueState, data: [flaggedReview], mutate })
		const fetchMock = jest
			.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
			.mockResolvedValue({ ok: true } as Response)
		globalThis.fetch = fetchMock
		const { rerender } = render(<FlaggedReviews />)

		await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
		await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1))
		expect(fetchMock).toHaveBeenCalledWith('/api/review/edit-review', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				...flaggedReview,
				report_history: undefined,
				admin_approved: true,
				flagged: false,
			}),
		})

		jest.mocked(useSWR).mockReturnValue({ ...queueState, data: [], mutate })
		rerender(<FlaggedReviews />)
		expect(screen.queryByText('Example landlord')).not.toBeInTheDocument()
	})
})
