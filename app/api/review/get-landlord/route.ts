import { getLandlordReviews } from '@/lib/review/landlords'
import { parseJsonObject } from '@/util/parseJsonObject'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { checkRouteRateLimit } from '@/util/routeHandlerRateLimit'

export function OPTIONS(request: Request) {
	const limited = checkRouteRateLimit(request)
	if (limited) return limited
	return handleCorsPreflight(request)!
}

export async function POST(request: Request) {
	const limited = checkRouteRateLimit(request)
	if (limited) return limited

	const input = (await parseJsonObject(request))?.input
	if (typeof input !== 'string' || !input.trim()) {
		return withCors(
			request,
			Response.json({ error: 'INVALID_REQUEST_BODY' }, { status: 400 }),
		)
	}

	let reviews = await getLandlordReviews(input)
	if (reviews.total === 0 && input.includes('%')) {
		// Some API callers send a URL-encoded name in the JSON body.
		let decodedInput = input
		try {
			decodedInput = decodeURIComponent(input)
		} catch {
			// The percent sign may be literal.
		}
		if (decodedInput !== input) reviews = await getLandlordReviews(decodedInput)
	}
	return withCors(request, Response.json(reviews))
}
