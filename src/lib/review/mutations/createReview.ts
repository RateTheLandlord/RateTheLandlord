import {
	filterReviewWithAI,
	type IResult,
} from '../moderation/checkReviewWithAI'
import sql from '@/lib/db'
import type { ReviewSubmission } from '../submission'
import { ReviewResponseStatus } from '../types/Responses'
import { createUserCode } from '../userCodes'
import { getExistingReviewsForLandlord } from '../landlords'
import {
	checkForLandlordSpam,
	pruneRecentReviews,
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
		inputReview.country_code,
	)

	if (reviewSpamDetected || landlordSpamDetected) {
		return spamBlockedResponse(reviewSpamDetected, landlordSpamDetected)
	}

	if (process.env.NEXT_PUBLIC_ENVIRONMENT === 'development')
		return insertReview(inputReview, {
			flagged: false,
			flagged_reason: 'DEV REVIEW',
		})

	const filterResult: IResult = await filterReviewWithAI(inputReview)
	return insertReview(inputReview, filterResult)
}

function spamBlockedResponse(
	similarReviewDetected: boolean,
	landlordSpamDetected: boolean,
): ReviewResponseStatus {
	captureServerEvent('review_spam_blocked', {
		similar_review_detected: similarReviewDetected,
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

async function insertReview(
	inputReview: ReviewSubmission,
	filterResult: IResult,
): Promise<ReviewResponseStatus> {
	const { code, hashedCode } = await createUserCode()
	const { landlord, country_code: countryCode } = inputReview
	try {
		const id = await sql.begin<number | null>(async (tx) => {
			// The recent-review ordering is shared by all landlords in this country.
			await tx`SELECT pg_advisory_xact_lock(hashtext('recent_review'), hashtext(${countryCode}))`
			if (await checkForLandlordSpam(landlord, countryCode, tx)) return null

			const [saved] = await tx<{ id: number }[]>`
				INSERT INTO review (
					landlord, country_code, city, state, zip, review, repair, health,
					stability, privacy, respect, flagged, flagged_reason, admin_approved,
					admin_edited, rent, user_code
				) VALUES (
					${landlord}, ${countryCode}, ${inputReview.city},
					${inputReview.state}, ${inputReview.zip}, ${inputReview.review},
					${inputReview.repair}, ${inputReview.health}, ${inputReview.stability},
					${inputReview.privacy}, ${inputReview.respect}, ${filterResult.flagged},
					${filterResult.flagged_reason}, NULL, FALSE, ${inputReview.rent}, ${hashedCode}
				)
				RETURNING id
			`
			await tx`
				INSERT INTO recent_review (landlord, country_code)
				VALUES (${landlord}, ${countryCode})
			`
			return saved.id
		})
		if (id === null) return spamBlockedResponse(false, true)

		await pruneRecentReviews().catch(() =>
			console.error('Unable to prune recent reviews'),
		)

		captureServerEvent('review_saved', {
			ai_flagged: filterResult.flagged,
		})

		return {
			message: 'Review successfully added',
			review_id: id,
			success: true,
			user_code: code,
		}
	} catch (e) {
		console.error('Error Creating Review')
		throw e
	}
}
