import { getResources } from '@/lib/tenantResource/resource'
import type { ResourceQuery } from '@/lib/tenantResource/Types'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export async function POST(request: Request) {
	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return limited

	const { queryParams = {} } = (await request.json()) as {
		queryParams?: ResourceQuery
	}
	return Response.json(await getResources(queryParams))
}
