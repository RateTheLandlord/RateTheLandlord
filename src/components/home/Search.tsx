'use client'

import { useAppDispatch } from '@/redux/hooks'
import { updateSearch } from '@/redux/query/querySlice'
import { useLandlordSuggestions } from '@/util/hooks/useLandlordSuggestions'
import {
	Combobox,
	ComboboxInput,
	ComboboxOption,
	ComboboxOptions,
	Transition,
} from '@headlessui/react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import posthog from 'posthog-js'
import { Fragment, useEffect, useRef, useState } from 'react'

const Search = () => {
	const t = useTranslations('filters')
	const dispatch = useAppDispatch()
	const router = useRouter()
	const [search, setSearch] = useState('')

	const {
		isSearching,
		landlordSuggestions: suggestions,
		hasCompletedSearch,
	} = useLandlordSuggestions(search)
	const lastTrackedResults = useRef<typeof suggestions | null>(null)

	useEffect(() => {
		if (hasCompletedSearch && lastTrackedResults.current !== suggestions) {
			lastTrackedResults.current = suggestions
			posthog.capture('landlord_search_completed', {
				result_count: suggestions.length,
			})
		}
	}, [hasCompletedSearch, suggestions])

	const submitCombo = (e: string | null) => {
		if (e) {
			posthog.capture('landlord_search_result_selected')
			dispatch(updateSearch(e))
			router.push(`/landlord/${encodeURIComponent(e)}`)
		}
	}
	return (
		<div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
			<div className='sm:flex'>
				<Combobox value={search} onChange={submitCombo}>
					<div data-testid='landlord-search-form' className='relative w-full'>
						<label
							htmlFor='landlord'
							className='sr-only block text-sm text-gray-700'
						>
							{`${t('search')} ${t('landlord')}`}
						</label>
						<ComboboxInput
							className='block w-full rounded-md border-0 bg-white px-4 py-3 text-base text-gray-900 placeholder-gray-500'
							placeholder={t('search-placeholder')}
							displayValue={(state: string) => state}
							onChange={(event) => setSearch(event.target.value)}
						/>

						<Transition
							as={Fragment}
							leave='transition ease-in duration-100'
							leaveFrom='opacity-100'
							leaveTo='opacity-0'
						>
							<ComboboxOptions className='ring-opacity-5 absolute z-10 mt-1 flex max-h-60 w-full flex-col overflow-auto rounded-md bg-white text-base shadow-lg ring-1 ring-black focus:outline-none sm:text-sm'>
								{suggestions.length === 0 && search !== '' ? (
									isSearching ? (
										<div className='relative cursor-default px-4 py-2 text-gray-700 select-none'>
											{t('loading')}.
										</div>
									) : (
										<button
											onClick={() => {
												posthog.capture('landlord_search_create_review_clicked')
												router.push('/create-review')
											}}
											className='hover:bg-primary relative cursor-pointer px-4 py-2 text-left text-gray-700 select-none'
										>
											{t('not-found')}
										</button>
									)
								) : (
									suggestions.map((landlord) => (
										<ComboboxOption
											key={landlord.landlord}
											className={({ active }) =>
												`cursor-pointer rounded-md p-2 text-left font-bold empty:invisible ${
													active ? 'bg-primary text-white' : ''
												}`
											}
											value={landlord.landlord}
										>
											{landlord.landlord}{' '}
											<span className='text-xs font-light'>{` - ${landlord.state}, ${landlord.country_code}`}</span>
										</ComboboxOption>
									))
								)}
							</ComboboxOptions>
						</Transition>
					</div>
				</Combobox>
			</div>
		</div>
	)
}

export default Search
