import { getLandlords } from '@/lib/review/landlords'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export function OPTIONS(request: Request) {
	return handleCorsPreflight(request)!
}

export async function POST(request: Request) {
	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return withCors(request, limited)

	const landlords = await getLandlords()
	return withCors(request, Response.json(landlords))
}
