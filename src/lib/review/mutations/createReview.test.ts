import { captureServerEvent } from '@/lib/analytics/captureServerEvent'
import type { TransactionSql } from 'postgres'
import { filterReviewWithAI } from '../moderation/checkReviewWithAI'
import {
	checkForLandlordSpam,
	pruneRecentReviews,
} from '../moderation/recentReviews'
import type { ReviewSubmission } from '../submission'
import { createUserCode } from '../userCodes'
import { submitReview } from './createReview'

jest.mock('@/lib/db', () => ({
	begin: (run: (query: TransactionSql) => Promise<number | null>) =>
		mockBegin(run),
}))
jest.mock('@/lib/analytics/captureServerEvent', () => ({
	captureServerEvent: jest.fn(),
}))
jest.mock('../landlords', () => ({ getExistingReviewsForLandlord: jest.fn() }))
jest.mock('../moderation/checkReviewWithAI', () => ({
	filterReviewWithAI: jest.fn(),
}))
jest.mock('../moderation/recentReviews', () => ({
	checkForLandlordSpam: jest.fn(),
	pruneRecentReviews: jest.fn(),
}))
jest.mock('../userCodes', () => ({ createUserCode: jest.fn() }))

const transactionQuery = jest.fn<
	Promise<{ id: number }[]>,
	[TemplateStringsArray, ...unknown[]]
>()
const mockBegin = jest.fn<
	Promise<number | null>,
	[(query: TransactionSql) => Promise<number | null>]
>()
const review: ReviewSubmission = {
	landlord: 'EXAMPLE OWNER',
	country_code: 'CA',
	city: 'TORONTO',
	state: 'ONTARIO',
	zip: 'M5V3A8',
	review: '',
	repair: 4,
	health: 4,
	stability: 4,
	privacy: 4,
	respect: 4,
	rent: null,
}

beforeEach(() => {
	jest.resetAllMocks()
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_ENVIRONMENT: 'production',
	})
	mockBegin.mockImplementation((run) =>
		run(transactionQuery as unknown as TransactionSql),
	)
	jest.mocked(pruneRecentReviews).mockResolvedValue(undefined)
	jest
		.mocked(filterReviewWithAI)
		.mockResolvedValue({ flagged: true, flagged_reason: 'test' })
	jest
		.mocked(createUserCode)
		.mockResolvedValue({ code: 'test-code', hashedCode: 'test-hash' })
})

afterEach(() => jest.restoreAllMocks())

it('records a spam block without writing a review', async () => {
	jest.mocked(checkForLandlordSpam).mockResolvedValue(true)
	await expect(submitReview(review)).resolves.toMatchObject({ success: false })
	expect(mockBegin).not.toHaveBeenCalled()
	expect(captureServerEvent).toHaveBeenCalledTimes(1)
	expect(captureServerEvent).toHaveBeenCalledWith('review_spam_blocked', {
		similar_review_detected: false,
		landlord_spam_detected: true,
	})
})

it('records a saved review only after PostgreSQL returns its ID', async () => {
	jest.mocked(checkForLandlordSpam).mockResolvedValue(false)
	transactionQuery.mockImplementation((statement) => {
		expect(captureServerEvent).not.toHaveBeenCalled()
		return Promise.resolve(
			statement[0].includes('INSERT INTO review') ? [{ id: 42 }] : [],
		)
	})
	await expect(submitReview(review)).resolves.toMatchObject({
		success: true,
		review_id: 42,
	})
	expect(captureServerEvent).toHaveBeenCalledTimes(1)
	expect(captureServerEvent).toHaveBeenCalledWith('review_saved', {
		ai_flagged: true,
	})
	expect(checkForLandlordSpam).toHaveBeenLastCalledWith(
		review.landlord,
		review.country_code,
		transactionQuery,
	)
	expect(transactionQuery.mock.calls[2].slice(1)).toEqual([
		review.landlord,
		review.country_code,
	])
})

it('rechecks recent activity in the transaction before saving', async () => {
	jest
		.mocked(checkForLandlordSpam)
		.mockResolvedValueOnce(false)
		.mockResolvedValueOnce(true)

	await expect(submitReview(review)).resolves.toMatchObject({ success: false })
	expect(transactionQuery).toHaveBeenCalledTimes(1)
	expect(pruneRecentReviews).not.toHaveBeenCalled()
})
