import { ReviewModerationNotice } from '@/components/reviews/ReviewModerationNotice'
import { REVIEW_TEXT_LIMIT } from '@/lib/review/submission'
import { countryName } from '@/util/helpers/getCountryCodes'
import { useEffect, useState } from 'react'

import { Message } from '@/lib/review/types/Responses'
import type {
	UserReview,
	UserUpdatedReview,
} from '@/util/interfaces/Interfaces'
import { useTranslations } from 'next-intl'
import posthog from 'posthog-js'
import { toast } from 'react-toastify'
import Button from '../ui/Button'
import ButtonLight from '../ui/ButtonLight'
import ModalShell from './ModalShell'
import { useReviewCodeRequest } from './useReviewCodeRequest'

const UserEditReviewModal = ({
	onClose,
	selectedReview,
}: {
	onClose: () => void
	selectedReview: UserReview
}) => {
	const t = useTranslations()
	const {
		country_code,
		city,
		state,
		zip,
		repair,
		health,
		stability,
		privacy,
		respect,
	} = selectedReview
	const [landlord, setLandlord] = useState(selectedReview.landlord)
	const [review, setReview] = useState(selectedReview.review ?? '')
	const [rent, setRent] = useState(String(selectedReview.rent ?? ''))
	const [userCode, setUserCode] = useState('')
	const { submit, submitting, codeError } = useReviewCodeRequest()

	const checkLocalStorageUserKey = () => {
		const key = localStorage.getItem(`rtl:${selectedReview.id}`)
		if (key) setUserCode(key)
	}

	useEffect(() => {
		checkLocalStorageUserKey()
	}, [])

	const onSubmitEditReview = async () => {
		// The update endpoint requires the original ratings, but never changes location.
		const editedReview: UserUpdatedReview = {
			landlord: landlord.trim(),
			review: review.trim(),
			rent: rent === '' ? null : Number(rent),
			repair,
			health,
			stability,
			privacy,
			respect,
		}
		const result = await submit('update', {
			review: editedReview,
			id: selectedReview?.id,
			user_code: userCode,
		})
		if (!result?.success) {
			if (result?.message === Message.INCORRECT) {
				posthog.capture('user_code.incorrect_code_entry')
			}
			return
		}

		toast.success(t('user-edit.success'))
		void fetch(
			`/api/force-revalidate?path=${encodeURIComponent(editedReview.landlord.toUpperCase())}`,
		).catch(() => console.error('Revalidate Failed'))
		posthog.capture('user_code.review_edited')
		onClose()
	}
	return (
		<ModalShell title={t('user-edit.edit')} onClose={onClose}>
			<>
				<div className='mt-1'>
					<div className='sm:col-span-3'>
						<label htmlFor='landlord' className='block text-sm text-gray-700'>
							{t('user-edit.landlord')}
						</label>
						<div className='mt-1'>
							<input
								type='text'
								name='landlord'
								id='landlord'
								required
								placeholder={t('user-edit.landlord')}
								maxLength={150}
								value={landlord}
								onChange={(e) => setLandlord(e.target.value)}
								className='block w-full rounded-md border-gray-300 p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm'
								data-testid='create-review-form-landlord-1'
							/>
						</div>
					</div>
					<div className='my-3 rounded-md bg-gray-50 p-3 text-sm text-gray-900'>
						<p className='mb-2 font-medium'>
							{t('user-edit.location-readonly')}
						</p>
						<dl className='grid grid-cols-2 gap-2'>
							<div>
								<dt className='text-gray-600'>{t('user-edit.country')}</dt>
								<dd>{countryName(country_code) || country_code}</dd>
							</div>
							<div>
								<dt className='text-gray-600'>{t('user-edit.city')}</dt>
								<dd>{city}</dd>
							</div>
							<div>
								<dt className='text-gray-600'>{t('user-edit.state')}</dt>
								<dd>{state}</dd>
							</div>
							{country_code !== 'IE' && zip && (
								<div>
									<dt className='text-gray-600'>{t('user-edit.zip')}</dt>
									<dd>{zip}</dd>
								</div>
							)}
						</dl>
					</div>
					<div className='sm:col-span-2'>
						<label htmlFor='rent' className='block text-sm text-gray-700'>
							{t('user-edit.rent')}
						</label>
						<div className='mt-1'>
							<input
								type='number'
								name='rent'
								id='rent'
								placeholder={t('user-edit.rent')}
								min={0}
								value={rent}
								onChange={(e) => setRent(e.target.value)}
								className='block w-full rounded-md border-gray-300 p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm'
								data-testid='create-review-form-rent-1'
							/>
						</div>
					</div>
					<div className='sm:col-span-2'>
						<label htmlFor='review' className='block text-sm text-gray-700'>
							{t('user-edit.review')}
						</label>
						<textarea
							rows={4}
							name='review'
							id='review'
							className='block w-full rounded-md border-gray-300 p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm'
							onChange={(e) => setReview(e.target.value)}
							maxLength={REVIEW_TEXT_LIMIT}
							value={review}
							data-testid='edit-review-modal-1'
						/>
					</div>
					<div className='sm:col-span-2'>
						<label htmlFor='user-code' className='block text-sm text-gray-700'>
							{t('user-edit.user-code')}
						</label>
						<div className='mt-1'>
							<input
								type='text'
								name='user-code'
								id='user-code'
								placeholder={t('user-edit.enter-code')}
								required
								value={userCode}
								onChange={(e) => setUserCode(e.target.value)}
								className='block w-full rounded-md border-gray-300 p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm'
								data-testid='create-review-form-moderation-reason-1'
							/>
						</div>
						{codeError && (
							<p role='alert' className='text-red-700'>
								{codeError}
							</p>
						)}
					</div>
				</div>
				<div className='mt-4'>
					<ReviewModerationNotice />
				</div>
				<div className='mt-5 gap-2 sm:mt-4 sm:flex sm:flex-row-reverse'>
					<Button
						label={t('user-edit.submit')}
						disabled={submitting || !landlord.trim() || Number(rent) < 0}
						onClick={() => void onSubmitEditReview()}
					>
						{t('user-edit.submit')}
					</Button>
					<ButtonLight type='button' onClick={onClose}>
						{t('user-edit.cancel')}
					</ButtonLight>
				</div>
			</>
		</ModalShell>
	)
}

export default UserEditReviewModal
