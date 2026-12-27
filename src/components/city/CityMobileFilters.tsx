import MobileFilterDrawer from '../ui/MobileFilterDrawer'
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
		<MobileFilterDrawer
			open={mobileFiltersOpen}
			onClose={() => setMobileFiltersOpen(false)}
		>
			<SearchBar
				setSearchState={(str: string) => dispatch(updateSearch(str))}
				value={query.searchFilter}
			/>

			{zipOptions && (
				<ComboBox
					state={zipFilter}
					setState={(opt: Options | null) => dispatch(updateZip(opt))}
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
		</MobileFilterDrawer>
	)
}
