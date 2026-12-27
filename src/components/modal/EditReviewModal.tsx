import { UserUpdateReviewResponse } from '@/lib/review/types/Responses'
import { getStates } from '@/util/countries/combineStates'
import countries from '@/util/countries/countries.json'
import { country_codes } from '@/util/helpers/getCountryCodes'
import { Review } from '@/util/interfaces/Interfaces'
import { useUser } from '@auth0/nextjs-auth0/client'
import dayjs from 'dayjs'
import { useState } from 'react'
import { toast } from 'react-toastify'
import Button from '../ui/Button'
import ButtonLight from '../ui/ButtonLight'
import TextInput from '../ui/TextInput'
import LargeTextInput from '../ui/LargeTextInput'
import ModalShell from './ModalShell'

const EditReviewModal = ({
	onClose,
	selectedReview,
}: {
	onClose: () => void
	selectedReview: Review
}) => {
	const [landlord, setLandlord] = useState<string>(
		selectedReview?.landlord || '',
	)
	const [country, setCountry] = useState<string>(
		selectedReview?.country_code || '',
	)
	const [city, setCity] = useState<string>(selectedReview?.city || '')
	const [province, setProvince] = useState<string>(selectedReview?.state || '')
	const [postal, setPostal] = useState<string>(selectedReview?.zip || '')
	const [review, setReview] = useState<string>(selectedReview?.review || '')
	const [rent, setRent] = useState<number | null>(selectedReview?.rent ?? null)
	const [suspiciousReason] = useState<string | null>(
		selectedReview?.suspicious_reason,
	)
	const [moderationReason, setModerationReason] = useState<string | null>(
		selectedReview?.moderation_reason || null,
	)
	const moderators = selectedReview?.moderator
		? [...selectedReview.moderator]
		: []

	const isIreland = country === 'IE'
	const provinces = getStates(country)
	const incompleteCountryChange =
		country !== selectedReview.country_code &&
		(!province || (!isIreland && !postal.trim()))

	const { user } = useUser()

	const date = dayjs().format('DD/MM/YYYY')

	const onSubmitEditReview = () => {
		if (typeof user?.admin_id === 'string') {
			moderators.unshift(`${user.admin_id} on ${date}`)
		}
		const apiUrl = '/api/review/edit-review'
		const editedReview = {
			...selectedReview,
			landlord: landlord.trim(),
			country_code: country.trim(),
			city: city.trim(),
			state: province.trim(),
			zip: postal.trim(),
			review: review.trim(),
			admin_edited: true,
			admin_approved: true,
			flagged: false,
			rent: rent,
			moderation_reason: moderationReason?.trim(),
			moderator: [...moderators],
			suspicious_reason: suspiciousReason,
		}
		fetch(apiUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(editedReview),
		})
			.then((result) => {
				if (!result.ok) {
					throw new Error()
				} else {
					return result.json()
				}
			})
			.then((data: UserUpdateReviewResponse) => {
				fetch(
					`/api/force-revalidate?path=${encodeURIComponent(landlord)}`,
				).catch(() => console.error('Revalidate Failed'))
				if (data.success) {
					toast.success('Success!')
				} else {
					toast.error(data.message)
				}
				onClose()
			})
			.catch((err) => {
				console.log(err)
				toast.error('Failure: Something went wrong, please try again.')
				onClose()
			})
	}
	return (
		<ModalShell title='Edit Review' onClose={onClose}>
			<>
				<div className='mt-1'>
					<TextInput
						id='landlord'
						title='Landlord'
						value={landlord}
						setValue={setLandlord}
						inputTestId='create-review-form-landlord-1'
						placeHolder='Landlord'
						required
					/>
					<div className='sm:col-span-3'>
						<label htmlFor='country' className='block text-sm text-gray-700'>
							Country
						</label>
						<div className='mt-1'>
							<select
								id='country'
								name='country'
								required
								value={country}
								onChange={(e) => {
									const nextCountry = e.target.value
									setCountry(nextCountry)
									const original = nextCountry === selectedReview.country_code
									setProvince(original ? selectedReview.state : '')
									setPostal(original ? selectedReview.zip : '')
								}}
								className='block w-full rounded-md border-gray-300 p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm'
							>
								{country_codes.map((country) => {
									return (
										<option key={country} value={country}>
											{countries[country as keyof typeof countries]}
										</option>
									)
								})}
							</select>
						</div>
					</div>
					<TextInput
						id='city'
						title='City'
						value={city}
						setValue={setCity}
						inputTestId='create-review-form-city-1'
						placeHolder='city'
						required
					/>
					<div className='sm:col-span-2'>
						<label htmlFor='region' className='block text-sm text-gray-700'>
							Province / State
						</label>
						<div className='mt-1'>
							<select
								id='region'
								name='region'
								required
								value={province}
								onChange={(e) => setProvince(e.target.value)}
								className='block w-full rounded-md border-gray-300 p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm'
							>
								<option value='' disabled>
									Select Province / State
								</option>
								{province &&
									!provinces.some((option) => option.value === province) && (
										<option>{province}</option>
									)}
								{provinces.map((province) => (
									<option key={province.value} value={province.value}>
										{province.name}
									</option>
								))}
							</select>
						</div>
					</div>
					{isIreland ? null : (
						<TextInput
							id='postal-code'
							title='Postal Code / ZIP'
							value={postal}
							setValue={setPostal}
							inputTestId='create-review-form-postal-code-1'
							placeHolder='Postal Code / ZIP'
							required
						/>
					)}
					<TextInput
						id='rent'
						title='Rent'
						value={rent}
						setValue={(str) => setRent(str === '' ? null : Number(str))}
						inputTestId='create-review-form-rent-1'
						placeHolder='Rent'
						type='number'
						required
					/>
					<LargeTextInput
						id='review'
						title='Review'
						value={review}
						setValue={setReview}
						testid='edit-review-modal-1'
					/>
					<TextInput
						id='moderation-reason'
						title='Moderation Reason'
						required
						placeHolder='Moderation Reason'
						value={moderationReason}
						setValue={setModerationReason}
						inputTestId='create-review-form-moderation-reason-1'
					/>
					<div className='sm:col-span-2'>
						<p className='block text-sm text-gray-700'>Previous Moderators</p>
						<div className='mt-1'>
							<p>{moderators.join(', ')}</p>
						</div>
					</div>
				</div>
				<div className='mt-5 gap-2 sm:mt-4 sm:flex sm:flex-row-reverse'>
					<Button
						label='Submit'
						disabled={incompleteCountryChange}
						onClick={onSubmitEditReview}
					>
						Submit
					</Button>
					<ButtonLight type='button' onClick={onClose}>
						Cancel
					</ButtonLight>
				</div>
			</>
		</ModalShell>
	)
}

export default EditReviewModal
