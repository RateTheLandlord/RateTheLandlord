import { getTrailingReviews } from '@/lib/analytics/review'
import type { ReviewQuery } from '@/lib/review/types/Queries'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export async function POST(request: Request) {
	const limited = await checkRouteRateLimit(request, 'browse')
	if (limited) return limited

	const { queryParams = {} } = (await request.json()) as {
		queryParams?: ReviewQuery
	}
	return Response.json(await getTrailingReviews(queryParams))
}
