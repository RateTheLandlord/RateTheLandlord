import { Fragment } from 'react'
import {
	Dialog,
	DialogPanel,
	PopoverGroup,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Options } from '@/util/interfaces/Interfaces'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { updateSearch, updateZip } from '@/redux/query/querySlice'
import ButtonLight from '../ui/ButtonLight'
import ComboBox from '../reviews/ui/Combobox'
import SearchBar from '../reviews/ui/Searchbar'
import { useTranslations } from 'next-intl'

interface FiltersProps {
	mobileFiltersOpen: boolean
	setMobileFiltersOpen: (bool: boolean) => void
	zipFilter: Options | null
	zipOptions?: Options[]
	updateParams: (action: 'apply' | 'clear') => void
}

export default function CityMobileFilters({
	mobileFiltersOpen,
	setMobileFiltersOpen,
	zipFilter,
	zipOptions,
	updateParams,
}: FiltersProps) {
	const dispatch = useAppDispatch()
	const query = useAppSelector((state) => state.query)
	const t = useTranslations('reviews')
	return (
		<Transition show={mobileFiltersOpen} as={Fragment}>
			<Dialog
				as='div'
				className='relative z-40 lg:hidden'
				onClose={setMobileFiltersOpen}
			>
				<TransitionChild
					as={Fragment}
					enter='transition-opacity ease-linear duration-300'
					enterFrom='opacity-0'
					enterTo='opacity-100'
					leave='transition-opacity ease-linear duration-300'
					leaveFrom='opacity-100'
					leaveTo='opacity-0'
				>
					<div className='bg-opacity-25 fixed inset-0 bg-black' />
				</TransitionChild>

				<div
					className='fixed inset-0 z-40 flex'
					data-testid='mobile-review-filters-1'
				>
					<TransitionChild
						as={Fragment}
						enter='transition ease-in-out duration-300 transform'
						enterFrom='translate-x-full'
						enterTo='translate-x-0'
						leave='transition ease-in-out duration-300 transform'
						leaveFrom='translate-x-0'
						leaveTo='translate-x-full'
					>
						<DialogPanel className='relative ml-auto flex h-full w-full max-w-xs flex-col overflow-y-auto bg-white py-4 pb-12 shadow-xl'>
							<div className='flex items-center justify-between px-4'>
								<h2 className='text-lg text-gray-900'>{t('filters')}</h2>
								<button
									type='button'
									className='-mr-2 flex h-10 w-10 items-center justify-center rounded-md bg-white p-2 text-gray-400'
									onClick={() => setMobileFiltersOpen(false)}
								>
									<span className='sr-only'>Close menu</span>
									<XMarkIcon className='h-6 w-6' aria-hidden='true' />
								</button>
							</div>

							{/* Filters */}
							<div className='mt-4'>
								<PopoverGroup className='mx-2 flex flex-col items-center gap-2 divide-y'>
									<SearchBar
										setSearchState={(str: string) =>
											dispatch(updateSearch(str))
										}
										value={query.searchFilter}
									/>

									{zipOptions && (
										<ComboBox
											state={zipFilter}
											setState={(opt: Options | null) =>
												dispatch(updateZip(opt))
											}
											options={zipOptions}
											name={t('zip')}
										/>
									)}
									<div className='w-full pt-2'>
										<button
											onClick={() => {
												updateParams('apply')
												setMobileFiltersOpen(false)
											}}
											className='bg-primary w-full rounded-lg py-2 text-white'
										>
											{t('update')}
										</button>
									</div>
									<div className='flex w-full justify-end pt-2'>
										<ButtonLight
											type='button'
											onClick={() => {
												updateParams('clear')
												setMobileFiltersOpen(false)
											}}
										>
											{t('clear')}
										</ButtonLight>
									</div>
								</PopoverGroup>
							</div>
						</DialogPanel>
					</TransitionChild>
				</div>
			</Dialog>
		</Transition>
	)
}
