import { isIP } from 'node:net'
import { consumeRateLimit } from './store'

const budgets = {
	browse: { limit: 60, windowSeconds: 60 },
	'submit-review': {
		limit: process.env.NEXT_PUBLIC_ENVIRONMENT === 'production' ? 2 : 1000,
		windowSeconds: 7 * 24 * 60 * 60,
	},
	'report-review': { limit: 10, windowSeconds: 60 },
	'review-code': { limit: 20, windowSeconds: 60 },
	revalidate: { limit: 20, windowSeconds: 60 },
}

function getClientIp(request: Request): string | null {
	const isProduction = process.env.NODE_ENV === 'production'
	const header =
		process.env.RATE_LIMIT_CLIENT_IP_HEADER?.trim() ||
		(isProduction ? 'x-rtl-client-ip' : 'x-forwarded-for')
	const ip = request.headers.get(header)?.trim()
	if (!ip) return isProduction ? null : '127.0.0.1'

	const family = isIP(ip)
	if (family === 0 || ip.includes('%')) return null
	if (family === 4) return ip

	// PostgreSQL normalizes IPv6 spelling, but mapped IPv4 uses a separate family.
	const mapped = /^\[::ffff:([0-9a-f]+):([0-9a-f]+)\]$/.exec(
		new URL(`http://[${ip}]/`).hostname,
	)
	if (!mapped) return ip
	const high = Number.parseInt(mapped[1], 16)
	const low = Number.parseInt(mapped[2], 16)
	return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`
}

export async function checkRouteRateLimit(
	request: Request,
	scope: keyof typeof budgets,
): Promise<Response | null> {
	const ip = getClientIp(request)
	if (ip) {
		const { limit, windowSeconds } = budgets[scope]
		try {
			if (await consumeRateLimit(scope, ip, limit, windowSeconds)) return null
			return new Response('Too Many Requests', {
				status: 429,
				headers: { 'Cache-Control': 'no-store' },
			})
		} catch (error) {
			console.error('API rate-limit store unavailable', {
				scope,
				code: (error as { code?: string })?.code,
			})
		}
	}

	if (scope === 'browse') return null
	return new Response('Service Unavailable', {
		status: 503,
		headers: { 'Cache-Control': 'no-store' },
	})
}
