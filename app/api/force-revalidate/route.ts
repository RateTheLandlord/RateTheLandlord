import { revalidatePath } from 'next/cache'
import { routing } from '@/i18n/routing'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'

export function OPTIONS(request: Request) {
	return handleCorsPreflight(request)!
}

export async function GET(request: Request) {
	const limited = await checkRouteRateLimit(request, 'revalidate')
	if (limited) return withCors(request, limited)

	const url = new URL(request.url)
	const landlord = url.searchParams.get('path')
	if (!landlord) {
		return withCors(
			request,
			Response.json({ message: 'Invalid path' }, { status: 401 }),
		)
	}

	try {
		const landlordPath = encodeURIComponent(landlord)
		for (const locale of routing.locales) {
			revalidatePath(`/${locale}/landlord/${landlordPath}`)
		}
		return withCors(request, Response.json({ revalidated: true }))
	} catch {
		return withCors(
			request,
			new Response('Error revalidating', { status: 500 }),
		)
	}
}
