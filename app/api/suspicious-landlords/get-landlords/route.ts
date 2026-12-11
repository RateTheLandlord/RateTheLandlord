import { getSuspiciousLandlords } from '@/lib/suspiciousLandlords/suspiciousLandlords'
import { getAdminRouteAuth } from '@/util/routeHandlerAdmin'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export async function POST(request: Request) {
	const { authorized } = await getAdminRouteAuth()
	if (!authorized) {
		return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 })
	}

	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return limited

	return Response.json(await getSuspiciousLandlords(), {
		headers: { 'Cache-Control': 'private, no-store' },
	})
}
