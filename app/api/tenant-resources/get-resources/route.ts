import { getResources } from '@/lib/tenantResource/resource'
import { parseJsonObject } from '@/util/parseJsonObject'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export async function POST(request: Request) {
	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return limited

	const body = await parseJsonObject(request)
	const result = body && (await getResources(body.queryParams))
	if (!result)
		return Response.json({ error: 'INVALID_REQUEST_BODY' }, { status: 400 })
	return Response.json(result)
}
