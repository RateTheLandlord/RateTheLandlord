import { Message } from '@/lib/review/types/Responses'
import { UserReview } from '@/util/interfaces/Interfaces'
import { useTranslations } from 'next-intl'
import posthog from 'posthog-js'
import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import Button from '../ui/Button'
import ButtonLight from '../ui/ButtonLight'
import ModalShell from './ModalShell'
import { useReviewCodeRequest } from './useReviewCodeRequest'

const UserRemoveReviewModal = ({
	onClose,
	selectedReview,
}: {
	onClose: () => void
	selectedReview: UserReview
}) => {
	const t = useTranslations()
	const landlord = selectedReview?.landlord || ''
	const review = selectedReview?.review || ''
	const [userCode, setUserCode] = useState('')
	const { submit, submitting, codeError } = useReviewCodeRequest()

	const checkLocalStorageUserKey = () => {
		const key = localStorage.getItem(`rtl:${selectedReview.id}`)
		if (key) setUserCode(key)
	}

	useEffect(() => {
		checkLocalStorageUserKey()
	}, [])

	const onSubmitRemoveReview = async () => {
		const result = await submit('delete', {
			id: selectedReview.id,
			user_code: userCode,
		})
		if (!result?.success) {
			if (result?.message === Message.INCORRECT) {
				setUserCode('')
				posthog.capture('user_code.incorrect_code_entry', {
					landlord: selectedReview.landlord,
					message: result.message,
				})
			}
			return
		}

		void fetch(
			`/api/force-revalidate?path=${encodeURIComponent(selectedReview.landlord)}`,
		)
			.then((response) => {
				if (!response.ok) throw new Error('Failed to revalidate')
			})
			.catch((error) => console.error(error))
		toast.success('Success!')
		posthog.capture('user_code.review_deleted', {
			landlord: selectedReview.landlord,
		})
		onClose()
	}

	return (
		<ModalShell title={t('user-delete.remove')} onClose={onClose}>
			<>
				<div className='mt-1'>
					<div className='sm:col-span-3'>
						<label htmlFor='landlord' className='block text-sm text-gray-700'>
							{t('user-delete.landlord')}:{' '}
							{landlord ? landlord : selectedReview?.landlord}
						</label>
					</div>
					<div className='sm:col-span-2'>
						<label htmlFor='review' className='block text-sm text-gray-700'>
							{t('user-delete.review')}:{' '}
							{review ? review : selectedReview?.review}
						</label>
					</div>
					<div className='sm:col-span-2'>
						<label htmlFor='user-code' className='block text-sm text-gray-700'>
							{t('user-delete.user-code')}
						</label>
						<div className='mt-1'>
							<input
								type='text'
								name='user-code'
								id='user-code'
								placeholder={t('user-delete.enter-code')}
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
				<div className='mt-5 gap-2 sm:mt-4 sm:flex sm:flex-row-reverse'>
					<Button
						disabled={submitting}
						onClick={() => void onSubmitRemoveReview()}
					>
						{t('user-delete.submit')}
					</Button>
					<ButtonLight onClick={onClose}>{t('user-delete.cancel')}</ButtonLight>
				</div>
			</>
		</ModalShell>
	)
}

export default UserRemoveReviewModal
