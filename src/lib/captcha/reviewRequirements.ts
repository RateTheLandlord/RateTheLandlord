import { REPORT_REVIEW_ACTION, SUBMIT_REVIEW_ACTION } from './reviewActions'

const DEFAULT_MINIMUM_SCORE = 0.5

export function reviewRequirements(
	action: typeof SUBMIT_REVIEW_ACTION | typeof REPORT_REVIEW_ACTION,
) {
	const value =
		action === SUBMIT_REVIEW_ACTION
			? process.env.CAPTCHA_SUBMIT_MIN_SCORE
			: process.env.CAPTCHA_REPORT_MIN_SCORE
	const score = Number(value)
	return {
		action,
		minimumScore: score > 0 && score <= 1 ? score : DEFAULT_MINIMUM_SCORE,
	}
}
