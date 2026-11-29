import { verifyToken } from '@/lib/captcha/verifyToken'
import { submitReview } from '@/lib/review/mutations/createReview'
import { parseReviewSubmission } from '@/lib/review/submission'
import { parseJsonObject } from '@/util/parseJsonObject'
import { checkRouteRateLimit } from '@/util/routeHandlerRateLimit'

const isProduction = process.env.NEXT_PUBLIC_ENVIRONMENT === 'production'
const rateLimit = isProduction ? 2 : 1000
const rateLimitWindow = 604800000

function methodNotAllowed() {
	return Response.json(
		{ message: 'Method Not Allowed' },
		{ status: 405, headers: { Allow: 'POST' } },
	)
}

export function GET() {
	return methodNotAllowed()
}

export function PUT() {
	return methodNotAllowed()
}

export function PATCH() {
	return methodNotAllowed()
}

export function DELETE() {
	return methodNotAllowed()
}

export function OPTIONS() {
	return methodNotAllowed()
}

export async function POST(request: Request) {
	const limited = checkRouteRateLimit(
		request,
		rateLimit,
		rateLimitWindow,
		'submit-review',
	)
	if (limited) return limited

	const body = await parseJsonObject(request)
	if (
		!body ||
		!('captchaToken' in body) ||
		typeof body.captchaToken !== 'string' ||
		!body.captchaToken.trim()
	) {
		return Response.json({ message: 'Invalid request body' }, { status: 400 })
	}
	const review = parseReviewSubmission(body.review)
	if (!review) {
		return Response.json({ message: 'Invalid review fields' }, { status: 400 })
	}

	try {
		const captchaValid = await verifyToken(body.captchaToken)
		if (!captchaValid) return Response.json('UNAUTHORIZED', { status: 401 })

		const result = await submitReview(review)
		return Response.json(result)
	} catch (error) {
		console.error('Error submitting review:', error)
		return Response.json(
			{ message: 'Unable to submit review' },
			{ status: 500 },
		)
	}
}
