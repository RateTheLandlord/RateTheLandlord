import MobileFilterDrawer from '../ui/MobileFilterDrawer'
import MobileSelectList from '@/components/reviews/ui/MobileSelectList'
import SearchBar from '@/components/reviews/ui/Searchbar'
import { Options } from '@/util/interfaces/Interfaces'
import { useTranslations } from 'next-intl'
import ComboBox from '@/components/reviews/ui/Combobox'
import { countryOptions } from '@/util/helpers/getCountryCodes'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
	updateResourceCity,
	updateResourceCountry,
	updateResourceSearch,
	updateResourceState,
} from '@/redux/resourceQuery/resourceQuerySlice'
import ButtonLight from '../ui/ButtonLight'

interface FiltersProps {
	mobileFiltersOpen: boolean
	setMobileFiltersOpen: (bool: boolean) => void
	countryFilter: Options | null
	stateFilter: Options | null
	cityFilter: Options | null
	cityOptions: Options[]
	stateOptions: Options[]
	updateParams: (action: 'apply' | 'clear') => void
}

export default function ResourceMobileFilters({
	mobileFiltersOpen,
	setMobileFiltersOpen,
	countryFilter,
	stateFilter,
	cityFilter,
	cityOptions,
	stateOptions,
	updateParams,
}: FiltersProps) {
	const dispatch = useAppDispatch()
	const query = useAppSelector((state) => state.resourceQuery)
	const t = useTranslations('filters')
	return (
		<MobileFilterDrawer
			open={mobileFiltersOpen}
			onClose={() => setMobileFiltersOpen(false)}
		>
			<SearchBar
				searchTitle={t('resources')}
				setSearchState={(str: string) => dispatch(updateResourceSearch(str))}
				value={query.searchFilter}
			/>

			<MobileSelectList
				state={countryFilter}
				setState={(opt: Options | null) => dispatch(updateResourceCountry(opt))}
				options={countryOptions}
				name={t('country')}
			/>
			<ComboBox
				state={stateFilter}
				setState={(opt: Options | null) => dispatch(updateResourceState(opt))}
				options={stateOptions}
				name={t('state')}
			/>
			<ComboBox
				state={cityFilter}
				setState={(opt: Options | null) => dispatch(updateResourceCity(opt))}
				options={cityOptions}
				name={t('city')}
			/>

			<div className='w-full pt-2'>
				<button
					onClick={() => {
						updateParams('apply')
						setMobileFiltersOpen(false)
					}}
					className='bg-primary w-full rounded-lg py-2 text-white'
				>
					{t('apply')}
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
