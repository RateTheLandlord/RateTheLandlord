import { getLandlordSuggestions } from '@/lib/review/landlords'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'
import { parseJsonObject } from '@/util/parseJsonObject'

export function OPTIONS(request: Request) {
	return handleCorsPreflight(request)!
}

export async function POST(request: Request) {
	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return withCors(request, limited)

	const body = await parseJsonObject(request)
	const input = body?.input
	const term =
		typeof input === 'string' && input.length <= 150 && !input.includes('\0')
			? input.replace(/[/@#$%^*<>?[\]{}|]/g, '').trim()
			: ''
	if (!term) {
		return withCors(
			request,
			Response.json({ error: 'INVALID_REQUEST_BODY' }, { status: 400 }),
		)
	}

	const landlords = await getLandlordSuggestions(term)
	return withCors(request, Response.json(landlords))
}
