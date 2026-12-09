import { validateRuntimeEnvironment } from '@/lib/env'
import type { Instrumentation } from 'next'
import { PHASE_PRODUCTION_BUILD } from 'next/constants'

export async function register() {
	validateRuntimeEnvironment()
	if (
		process.env.NEXT_RUNTIME === 'nodejs' &&
		process.env.NODE_ENV === 'production' &&
		process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD
	) {
		const { scheduleReviewPurge } =
			await import('@/lib/review/mutations/scheduleReviewPurge')
		scheduleReviewPurge()
		const { scheduleRateLimitCleanup } =
			await import('@/lib/rateLimiting/scheduleCleanup')
		scheduleRateLimitCleanup()
	}
}

export const onRequestError: Instrumentation.onRequestError = (
	error,
	request,
	context,
) => {
	const errorDetails =
		error instanceof Error
			? {
					name: error.name,
					message: error.message,
					stack: error.stack,
				}
			: { message: String(error) }

	const digest =
		typeof error === 'object' && error !== null && 'digest' in error
			? String(error.digest)
			: undefined

	console.error(
		JSON.stringify({
			level: 'error',
			source: 'next-request-error',
			error: errorDetails,
			digest,
			method: request.method,
			path: request.path.split('?')[0],
			router: context.routerKind,
			route: context.routePath,
			routeType: context.routeType,
		}),
	)
}
