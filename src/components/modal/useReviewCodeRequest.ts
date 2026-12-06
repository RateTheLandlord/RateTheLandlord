import { REVIEW_CODE_RETRY_ACTION } from '@/lib/review/reviewCodeRecovery'
import {
	Message,
	type UserUpdateReviewResponse,
} from '@/lib/review/types/Responses'
import { FetchResponseError } from '@/util/helpers/fetcher'
import type { UserUpdatedReview } from '@/util/interfaces/Interfaces'
import { useTranslations } from 'next-intl'
import { useReCaptcha } from 'next-recaptcha-v3'
import { useRef, useState } from 'react'

type ReviewCodeRequest = {
	id?: number
	user_code: string
	review?: UserUpdatedReview
}

const errorKeys: Partial<Record<Message, string>> = {
	[Message.INCORRECT]: 'incorrect',
	[Message.NO_CODE]: 'unavailable',
	[Message.NOT_FOUND]: 'review-unavailable',
	[Message.RATE_LIMIT]: 'verification-failed',
	[Message.VERIFICATION_FAILED]: 'verification-failed',
}

async function requestReviewChange(
	action: 'update' | 'delete',
	body: ReviewCodeRequest & { captchaToken?: string },
): Promise<UserUpdateReviewResponse> {
	const response = await fetch(`/api/user-update/${action}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	})
	if (!response.ok) throw new FetchResponseError(response.status)
	return (await response.json()) as UserUpdateReviewResponse
}

export function useReviewCodeRequest() {
	const t = useTranslations('user-code')
	const { executeRecaptcha } = useReCaptcha()
	const pending = useRef(false)
	const [submitting, setSubmitting] = useState(false)
	const [codeError, setCodeError] = useState('')

	async function submit(action: 'update' | 'delete', body: ReviewCodeRequest) {
		if (pending.current) return
		if (!body.user_code.trim()) {
			setCodeError(t('required'))
			return
		}

		pending.current = true
		setSubmitting(true)
		setCodeError('')
		try {
			let result = await requestReviewChange(action, body)
			if (result.message === Message.RATE_LIMIT) {
				const captchaToken = await executeRecaptcha(
					REVIEW_CODE_RETRY_ACTION,
				).catch(() => undefined)
				if (!captchaToken) {
					setCodeError(t('verification-failed'))
					return
				}
				result = await requestReviewChange(action, { ...body, captchaToken })
			}

			if (!result.success) {
				setCodeError(t(errorKeys[result.message] ?? 'request-failed'))
			}
			return result
		} catch (error) {
			setCodeError(
				t(
					error instanceof FetchResponseError && error.status === 429
						? 'try-later'
						: 'request-failed',
				),
			)
		} finally {
			pending.current = false
			setSubmitting(false)
		}
	}

	return { submit, submitting, codeError }
}
