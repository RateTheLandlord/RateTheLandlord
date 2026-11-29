import { filterReviewWithAI, IResult } from '../moderation/checkReviewWithAI'
import sql from '@/lib/db'
import type { ReviewSubmission } from '../submission'
import { ReviewResponseStatus } from '../types/Responses'
import { createUserCode } from '../userCodes'
import { getExistingReviewsForLandlord } from '../landlords'
import {
	checkForLandlordSpam,
	updateRecentReviews,
} from '../moderation/recentReviews'
import { checkReviewsForSimilarity } from '../moderation/reviewSimilarity'
import { captureServerEvent } from '@/lib/analytics/captureServerEvent'

export async function submitReview(
	inputReview: ReviewSubmission,
): Promise<ReviewResponseStatus> {
	const reviewSpamDetected =
		inputReview.review.length > 0 &&
		checkReviewsForSimilarity(
			await getExistingReviewsForLandlord(inputReview),
			inputReview.review,
		)

	const landlordSpamDetected: boolean = await checkForLandlordSpam(
		inputReview.landlord,
	)

	// Don't post the review to the DB if we detect spam
	if (reviewSpamDetected || landlordSpamDetected) {
		captureServerEvent('review_spam_blocked', {
			similar_review_detected: reviewSpamDetected,
			landlord_spam_detected: landlordSpamDetected,
		})
		return {
			message:
				'This landlord is currently under spam protection please try again later',
			success: false,
			user_code: '',
			review_id: 0,
		}
	}

	updateRecentReviews(inputReview.landlord).catch(() =>
		console.error(`Error Updating Recent Reviews for ${inputReview.landlord}`),
	)
	if (process.env.NEXT_PUBLIC_ENVIRONMENT === 'development')
		return insertReview(inputReview, {
			flagged: false,
			flagged_reason: 'DEV REVIEW',
		})

	const filterResult: IResult = await filterReviewWithAI(inputReview)
	return insertReview(inputReview, filterResult)
}

async function insertReview(
	inputReview: ReviewSubmission,
	filterResult: IResult,
): Promise<ReviewResponseStatus> {
	const { code, hashedCode } = await createUserCode()
	try {
		const id = await sql<{ id: number }[]>`
			INSERT INTO review (
				landlord, country_code, city, state, zip, review, repair, health,
				stability, privacy, respect, flagged, flagged_reason, admin_approved,
				admin_edited, rent, user_code
			) VALUES (
				${inputReview.landlord}, ${inputReview.country_code}, ${inputReview.city},
				${inputReview.state}, ${inputReview.zip}, ${inputReview.review},
				${inputReview.repair}, ${inputReview.health}, ${inputReview.stability},
				${inputReview.privacy}, ${inputReview.respect}, ${filterResult.flagged},
				${filterResult.flagged_reason}, NULL, FALSE, ${inputReview.rent}, ${hashedCode}
			)
			RETURNING id;
		`

		captureServerEvent('review_saved', {
			ai_flagged: filterResult.flagged,
		})

		return {
			message: 'Review successfully added',
			review_id: id[0].id,
			success: true,
			user_code: code,
		}
	} catch (e) {
		console.error('Error Creating Review')
		throw e
	}
}
