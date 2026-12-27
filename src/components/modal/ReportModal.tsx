import { REPORT_REVIEW_ACTION } from '@/lib/captcha/reviewActions'
import { UserReview } from '@/util/interfaces/Interfaces'
import { Description, DialogTitle } from '@headlessui/react'
import { useTranslations } from 'next-intl'
import { useReCaptcha } from 'next-recaptcha-v3'
import posthog from 'posthog-js'
import { useState } from 'react'
import ModalShell from './ModalShell'
import Button from '../ui/Button'
import ButtonLight from '../ui/ButtonLight'
import { toast } from 'react-toastify'

interface IReportReason {
	id: number
	key: string
	reason: string
}

const reportReasons: IReportReason[] = [
	{
		id: 1,
		key: 'address',
		reason: 'address',
	},
	{
		id: 3,
		key: 'fake',
		reason: 'fake',
	},
	{
		id: 4,
		key: 'language',
		reason: 'language',
	},
	{
		id: 5,
		key: 'sensitive',
		reason: 'sensitive',
	},
	{
		id: 8,
		key: 'other',
		reason: 'other',
	},
]

function ReportModal({
	onClose,
	selectedReview,
}: {
	onClose: () => void
	selectedReview: UserReview
}) {
	const t = useTranslations('reviews')
	const tr = useTranslations('report')
	const [reason, setReason] = useState<string>(reportReasons[0].key)
	const [selectedReason, setSelectedReason] = useState<IReportReason>(
		reportReasons[0],
	)
	const [isSubmitting, setIsSubmitting] = useState(false)

	const { executeRecaptcha } = useReCaptcha()

	const handleSubmit = async () => {
		if (!selectedReview || isSubmitting) return

		const category = selectedReason.key
		let stage: 'recaptcha' | 'submission' = 'recaptcha'
		let statusCode: number | undefined

		setIsSubmitting(true)
		posthog.capture('review_report_submission_attempted', { category })
		try {
			const token = await executeRecaptcha(REPORT_REVIEW_ACTION)
			if (!token) throw new Error('reCAPTCHA token missing')

			stage = 'submission'
			const response = await fetch('/api/review/flag-review', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					id: selectedReview.id,
					captchaToken: token,
					flagged_reason: reason,
				}),
			})
			if (!response.ok) {
				statusCode = response.status
				throw new Error('Review report request failed')
			}
		} catch {
			posthog.capture('review_report_submission_failed', {
				category,
				stage,
				status_code: statusCode,
			})
			toast.error(t('report.error'))
			onClose()
			return
		} finally {
			setIsSubmitting(false)
		}

		posthog.capture('review_report_submitted', { category })
		toast.success(t('report.success'))
		onClose()
	}
	return (
		<ModalShell title={t('report.report')} onClose={onClose}>
			<DialogTitle className='mb-2 text-center text-xl'>
				{t('report.report')}
			</DialogTitle>
			<Description className='text-sm'>{t('report.description')}</Description>

			<div className='mb-3'>
				<label
					htmlFor='reason'
					className='block text-sm leading-6 text-gray-900'
				>
					{t('report.select-reason')}
				</label>
				<select
					id='reason'
					name='reason'
					className='mt-2 block w-full rounded-md border-0 py-1.5 pr-10 pl-3 text-gray-900 ring-1 ring-gray-300 ring-inset focus:ring-2 focus:ring-indigo-600 sm:text-sm sm:leading-6'
					defaultValue={reason}
					onChange={(e) => {
						const selected: IReportReason[] = reportReasons.filter(
							(reason: IReportReason) => reason.key === e.target.value,
						)
						setSelectedReason(selected[0])
						setReason(selected[0].key)
					}}
				>
					{reportReasons.map((reason) => {
						return (
							<option key={reason.id} value={reason.key}>
								{tr(reason.reason)}
							</option>
						)
					})}
				</select>
			</div>

			{selectedReason.key === 'other' ? (
				<div className='mb-3'>
					<label htmlFor='report' className='block text-sm text-gray-700'>
						{t('report.reason')}
					</label>
					<div className='mt-1'>
						<textarea
							rows={4}
							name='report'
							id='report'
							onChange={(e) =>
								setReason(`${selectedReason.key}: ${e.target.value}`)
							}
							className='block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm'
							placeholder='Write your reasoning here...'
						/>
						<p
							className={`text-xs ${
								reason.length >= 255 ? 'text-red-400' : 'text-black'
							}`}
						>
							{t('report.limit', { total: reason.length - 5 })}
						</p>
					</div>
				</div>
			) : null}

			<div className='flex flex-row justify-center gap-5 sm:gap-3'>
				<ButtonLight onClick={onClose} label={t('report.cancel')}>
					{t('report.cancel')}
				</ButtonLight>
				<Button
					testid='report-submit-button'
					onClick={() => void handleSubmit()}
					disabled={isSubmitting || reason.length >= 255}
					label={t('report.submit')}
				>
					{t('report.submit')}
				</Button>
			</div>
		</ModalShell>
	)
}

export default ReportModal
