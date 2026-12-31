const VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify'

interface CaptchaResponse {
	success: boolean
	action?: string
	score?: number
	'error-codes'?: string[]
}

type CaptchaRequirements = { action: string; minimumScore: number }

export async function verifyToken(
	token: string,
	requirements: CaptchaRequirements,
): Promise<boolean> {
	const secret = process.env.CAPTCHA_SECRET_KEY

	const staging =
		process.env.NODE_ENV === 'production' &&
		process.env.NEXT_PUBLIC_ENVIRONMENT === 'development'

	// Log only the expected action and fixed categories. Provider data can contain user input.
	function reject(reason: string) {
		if (staging) {
			console.info('Staging reCAPTCHA rejected', {
				action: requirements.action,
				reason,
			})
		}
		return false
	}

	if (!secret) return reject('missing-secret')
	if (typeof token !== 'string' || !token.trim()) return reject('missing-token')

	try {
		const body = new URLSearchParams({
			secret,
			response: token,
		})

		const response = await fetch(VERIFY_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: body.toString(),
			signal: AbortSignal.timeout(5000),
		})

		if (!response.ok) return reject('provider-http-error')

		const result = (await response.json()) as CaptchaResponse
		const errors = result['error-codes']
		if (errors?.length) {
			if (
				errors.includes('invalid-input-secret') ||
				errors.includes('missing-input-secret')
			)
				return reject('invalid-secret')
			if (errors.includes('timeout-or-duplicate'))
				return reject('expired-or-reused-token')
			if (errors.includes('Over free quota.')) return reject('over-quota')
			return reject('provider-error')
		}
		if (result.success !== true) return reject('verification-failed')
		if (result.action !== requirements.action) return reject('action-mismatch')
		if (
			typeof result.score !== 'number' ||
			!Number.isFinite(result.score) ||
			result.score < 0 ||
			result.score > 1
		)
			return reject('invalid-score')

		if (staging) {
			console.info('Staging reCAPTCHA score', {
				action: requirements.action,
				score: result.score,
				minimumScore: requirements.minimumScore,
			})
		}
		return result.score >= requirements.minimumScore
	} catch {
		return reject('provider-unavailable-or-invalid-response')
	}
}
