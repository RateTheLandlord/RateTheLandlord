import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
	updateAddress,
	updateCity,
	updateDescription,
	updateHref,
	updateName,
	updatePhone,
	updateResource,
} from '@/redux/resource/resourceSlice'
import { Resource } from '@/util/interfaces/Interfaces'
import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import CountrySelector from '../ui/CountrySelector'
import LargeTextInput from '../ui/LargeTextInput'
import Button from '../ui/Button'
import ButtonLight from '../ui/ButtonLight'
import StateSelector from '../ui/StateSelector'
import TextInput from '../ui/TextInput'
import ModalShell from './ModalShell'

const EditResourceModal = ({
	onClose,
	selectedResource,
}: {
	onClose: () => void
	selectedResource: Resource
}) => {
	const {
		name,
		country_code,
		city,
		state,
		address,
		phone_number,
		description,
		href,
	} = useAppSelector((state) => state.resource)
	const dispatch = useAppDispatch()

	useEffect(() => {
		if (selectedResource) {
			dispatch(updateResource(selectedResource))
		}
	}, [dispatch, selectedResource])

	const [loading, setLoading] = useState(false)

	const onSubmitEditResource = () => {
		setLoading(true)
		const editedResource = {
			...selectedResource,
			name: name,
			country_code,
			city: city,
			state: state,
			address: address,
			phone_number,
			description: description,
			href: href,
		}
		fetch('/api/tenant-resources/edit-resource', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(editedResource),
		})
			.then((result) => {
				if (!result.ok) {
					throw new Error()
				}
			})
			.then(() => {
				onClose()
				toast.success('Success!')
			})
			.catch((err) => {
				console.log(err)
				toast.error('Failure: Something went wrong, please try again.')
				onClose()
			})
			.finally(() => setLoading(false))
	}

	return (
		<ModalShell title='Edit Resource' onClose={onClose}>
			<>
				<div className='mt-1'>
					<TextInput
						title='Name'
						value={name}
						setValue={(str: string) => dispatch(updateName(str))}
						id='name'
						placeHolder='Name'
					/>

					<TextInput
						title='Address'
						value={address}
						setValue={(str: string) => dispatch(updateAddress(str))}
						id='address'
						placeHolder='Address '
					/>

					<TextInput
						title='Phone Number'
						value={phone_number}
						setValue={(str: string) => dispatch(updatePhone(str))}
						id='phone'
						placeHolder='Phone Number'
					/>
					<TextInput
						title='Link'
						value={href}
						setValue={(str: string) => dispatch(updateHref(str))}
						id='href'
						placeHolder='Link'
					/>

					<TextInput
						id='city'
						title='City'
						value={city}
						setValue={(str) => dispatch(updateCity(str))}
						inputTestId='create-review-form-city-1'
						placeHolder='City'
						required
					/>

					<StateSelector isResource noState={true} />

					<CountrySelector isResource />

					<LargeTextInput
						title='Description'
						setValue={(str: string) => dispatch(updateDescription(str))}
						id='description'
						value={description}
					/>
				</div>
				<div className='mt-5 flex flex-col gap-2 sm:mt-4 sm:flex-row-reverse'>
					<Button
						type='button'
						label='Submit'
						loading={loading}
						onClick={onSubmitEditResource}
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

export default EditResourceModal
