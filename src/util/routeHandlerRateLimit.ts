import { isRateLimited } from '@/util/rateLimitStore'

export function checkReviewCodeRateLimit(request: Request): Response | null {
	return checkRouteRateLimit(request, 20, 60_000, 'review-code')
}

export function checkRouteRateLimit(
	request: Request,
	limit = 20,
	windowMs = 60 * 1000,
	scope = '',
): Response | null {
	const ip =
		request.headers.get('x-forwarded-for') ||
		request.headers.get('x-real-ip') ||
		'unknown'
	const key = scope ? `${scope}:${ip}` : ip
	if (isRateLimited(key, limit, windowMs)) {
		return new Response('Too Many Requests', { status: 429 })
	}
	return null
}
