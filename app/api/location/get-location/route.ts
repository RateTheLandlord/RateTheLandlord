import { getLocations } from '@/lib/location/location'
import type { Options } from '@/util/interfaces/Interfaces'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export function OPTIONS(request: Request) {
	return handleCorsPreflight(request)!
}

export async function POST(request: Request) {
	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return withCors(request, limited)

	const { zipCodes, country_code } = (await request.json()) as {
		zipCodes: Options[]
		country_code: string
	}
	const locations = await getLocations(zipCodes, country_code)
	return withCors(request, Response.json(locations))
}
