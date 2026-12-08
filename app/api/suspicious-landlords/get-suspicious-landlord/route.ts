import { getOneSuspiciousLandlord } from '@/lib/suspiciousLandlords/suspiciousLandlords'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export async function GET(request: Request) {
	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return limited

	const url = new URL(request.url)
	const landlord = url.searchParams.get('landlord') || ''
	return Response.json(await getOneSuspiciousLandlord(landlord))
}
