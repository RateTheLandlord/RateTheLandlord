import { getOtherLandlords } from '@/lib/review/landlords'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export function OPTIONS(request: Request) {
	return handleCorsPreflight(request)!
}

export async function GET(request: Request) {
	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return withCors(request, limited)

	const url = new URL(request.url)
	const landlord = url.searchParams.get('landlord') || ''
	const landlords = await getOtherLandlords(landlord)
	return withCors(request, Response.json(landlords))
}
