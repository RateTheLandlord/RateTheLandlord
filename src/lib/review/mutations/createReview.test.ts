import { captureServerEvent } from '@/lib/analytics/captureServerEvent'
import sql from '@/lib/db'
import { filterReviewWithAI } from '../moderation/checkReviewWithAI'
import {
	checkForLandlordSpam,
	updateRecentReviews,
} from '../moderation/recentReviews'
import type { ReviewSubmission } from '../submission'
import { createUserCode } from '../userCodes'
import { submitReview } from './createReview'

jest.mock('@/lib/db', () => jest.fn())
jest.mock('@/lib/analytics/captureServerEvent', () => ({
	captureServerEvent: jest.fn(),
}))
jest.mock('../landlords', () => ({ getExistingReviewsForLandlord: jest.fn() }))
jest.mock('../moderation/checkReviewWithAI', () => ({
	filterReviewWithAI: jest.fn(),
}))
jest.mock('../moderation/recentReviews', () => ({
	checkForLandlordSpam: jest.fn(),
	updateRecentReviews: jest.fn(),
}))
jest.mock('../userCodes', () => ({ createUserCode: jest.fn() }))

const database = sql as unknown as jest.Mock<Promise<{ id: number }[]>>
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
	jest.mocked(updateRecentReviews).mockResolvedValue(undefined)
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
	expect(database).not.toHaveBeenCalled()
	expect(captureServerEvent).toHaveBeenCalledTimes(1)
	expect(captureServerEvent).toHaveBeenCalledWith('review_spam_blocked', {
		similar_review_detected: false,
		landlord_spam_detected: true,
	})
})

it('records a saved review only after PostgreSQL returns its ID', async () => {
	jest.mocked(checkForLandlordSpam).mockResolvedValue(false)
	database.mockImplementation(() => {
		expect(captureServerEvent).not.toHaveBeenCalled()
		return Promise.resolve([{ id: 42 }])
	})
	await expect(submitReview(review)).resolves.toMatchObject({
		success: true,
		review_id: 42,
	})
	expect(captureServerEvent).toHaveBeenCalledTimes(1)
	expect(captureServerEvent).toHaveBeenCalledWith('review_saved', {
		ai_flagged: true,
	})
})
