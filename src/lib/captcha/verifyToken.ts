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
	requirements?: CaptchaRequirements,
): Promise<boolean> {
	const secret = process.env.CAPTCHA_SECRET_KEY

	if (!secret || typeof token !== 'string' || token.trim().length === 0) {
		return false
	}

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

		if (!response.ok) {
			return false
		}

		const result = (await response.json()) as CaptchaResponse
		if (result.success !== true) return false
		if (!requirements) return true

		return (
			!result['error-codes']?.length &&
			result.action === requirements.action &&
			typeof result.score === 'number' &&
			result.score >= requirements.minimumScore &&
			result.score <= 1
		)
	} catch {
		return false
	}
}
