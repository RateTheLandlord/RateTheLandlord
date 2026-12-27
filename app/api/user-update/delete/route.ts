import { parseJsonObject } from '@/util/parseJsonObject'
import { userDeleteReview } from '@/lib/review/mutations/userDeleteReview'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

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

		const { id, user_code, captchaToken } = body
		if (
			typeof id !== 'number' ||
			!Number.isSafeInteger(id) ||
			id <= 0 ||
			typeof user_code !== 'string' ||
			user_code.trim().length === 0 ||
			user_code.length > 256 ||
			(captchaToken !== undefined &&
				(typeof captchaToken !== 'string' || !captchaToken.trim()))
		) {
			return withCors(
				request,
				Response.json({ error: 'INVALID_REQUEST_BODY' }, { status: 400 }),
			)
		}

		const result = await userDeleteReview(id, user_code, captchaToken)
		return withCors(request, Response.json(result))
	} catch (error) {
		console.error('Failed to delete user review:', error)
		return withCors(
			request,
			Response.json({ error: 'INTERNAL_SERVER_ERROR' }, { status: 500 }),
		)
	}
}
