import { parseJsonObject } from '@/util/parseJsonObject'
import { userUpdateReview } from '@/lib/review/mutations/userUpdateReview'
import { REVIEW_TEXT_LIMIT } from '@/lib/review/submission'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'
import type { UserUpdatedReview } from '@/util/interfaces/Interfaces'

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

const isValidReview = (value: unknown): value is UserUpdatedReview => {
	if (!isRecord(value)) return false

	if (
		typeof value.landlord !== 'string' ||
		value.landlord.trim().length === 0 ||
		value.landlord.length > 150 ||
		typeof value.review !== 'string' ||
		value.review.trim().length > REVIEW_TEXT_LIMIT ||
		value.review.includes('\0')
	) {
		return false
	}

	const ratings = [
		Number(value.repair),
		Number(value.health),
		Number(value.stability),
		Number(value.privacy),
		Number(value.respect),
	]

	if (
		!ratings.every(
			(rating) =>
				typeof rating === 'number' &&
				Number.isFinite(rating) &&
				rating >= 1 &&
				rating <= 5,
		)
	) {
		return false
	}

	return (
		value.rent === null ||
		(typeof value.rent === 'number' &&
			Number.isFinite(value.rent) &&
			value.rent >= 0)
	)
}

export function OPTIONS(request: Request) {
	return handleCorsPreflight(request)!
}

export async function POST(request: Request) {
	const limited = await checkRouteRateLimit(request, 'review-code')
	if (limited) return withCors(request, limited)

	try {
		const body = await parseJsonObject(request)
		if (!body) {
			return withCors(
				request,
				Response.json({ error: 'INVALID_REQUEST_BODY' }, { status: 400 }),
			)
		}

		const { id, review, user_code, captchaToken } = body
		if (
			typeof id !== 'number' ||
			!Number.isSafeInteger(id) ||
			id <= 0 ||
			typeof user_code !== 'string' ||
			user_code.trim().length === 0 ||
			user_code.length > 256 ||
			(captchaToken !== undefined &&
				(typeof captchaToken !== 'string' || !captchaToken.trim())) ||
			!isValidReview(review)
		) {
			return withCors(
				request,
				Response.json({ error: 'INVALID_REQUEST_BODY' }, { status: 400 }),
			)
		}

		const result = await userUpdateReview(id, review, user_code, captchaToken)
		return withCors(request, Response.json(result))
	} catch (error) {
		console.error('Failed to update user review:', error)
		return withCors(
			request,
			Response.json({ error: 'INTERNAL_SERVER_ERROR' }, { status: 500 }),
		)
	}
}
