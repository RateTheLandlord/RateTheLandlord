import MobileFilterDrawer from '../ui/MobileFilterDrawer'
import SearchBar from './ui/Searchbar'
import { Options } from '@/util/interfaces/Interfaces'
import { useTranslations } from 'next-intl'
import ComboBox from './ui/Combobox'
import ButtonLight from '../ui/ButtonLight'
import Button from '../ui/Button'

interface FiltersProps {
	mobileFiltersOpen: boolean
	setMobileFiltersOpen: (bool: boolean) => void
	cityFilter: Options | null
	zipFilter: Options | null
	dynamicCityOptions: Options[]
	dynamicZipOptions: Options[]
	searchFilter: string
	onSearchChange: (value: string) => void
	onCityChange: (value: Options | null) => void
	onZipChange: (value: Options | null) => void
	onApply: () => void
	onClear: () => void
}

export default function MobileReviewFilters({
	mobileFiltersOpen,
	setMobileFiltersOpen,
	cityFilter,
	zipFilter,
	dynamicCityOptions,
	dynamicZipOptions,
	searchFilter,
	onSearchChange,
	onCityChange,
	onZipChange,
	onApply,
	onClear,
}: FiltersProps) {
	const t = useTranslations('reviews')

	return (
		<MobileFilterDrawer
			open={mobileFiltersOpen}
			onClose={() => setMobileFiltersOpen(false)}
		>
			<SearchBar setSearchState={onSearchChange} value={searchFilter} />

			<ComboBox
				state={cityFilter}
				setState={onCityChange}
				options={dynamicCityOptions}
				name={t('city')}
			/>

			<ComboBox
				state={zipFilter}
				setState={onZipChange}
				options={dynamicZipOptions}
				name={t('zip')}
			/>

			<div className='flex w-full justify-end gap-2 pt-2'>
				<ButtonLight type='button' onClick={onClear}>
					{t('clear')}
				</ButtonLight>
				<Button label={t('update')} onClick={onApply}>
					{t('update')}
				</Button>
			</div>
		</MobileFilterDrawer>
	)
}
