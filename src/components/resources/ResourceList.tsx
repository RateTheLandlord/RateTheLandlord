'use client'

import { sortOptions } from '@/util/helpers/filterOptions'
import { ResourceResponse, SortOptions } from '@/util/interfaces/Interfaces'
import { useMemo, useState } from 'react'
import { getCityOptions, getStateOptions } from '../reviews/functions'
import InfiniteScroll from './InfiniteScrollResources'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import ResourceFilters from './ResourceFilters'
import {
	clearResourceFilters,
	updateResourceActiveFilters,
} from '@/redux/resourceQuery/resourceQuerySlice'
import BrowseResults from '../ui/BrowseResults'
import useInfiniteScroll from '@/util/hooks/useInfiniteScroll'
import { fetchResources } from '@/util/helpers/fetchReviews'
import ResourceMobileFilters from './ResourceMobileFilters'
import ButtonLight from '../ui/ButtonLight'
import { useTranslations } from 'next-intl'

const resourceSortOptions: SortOptions[] = sortOptions.filter((r) => r.id < 5)

const defaultParams = {
	sort: resourceSortOptions[2].value,
	state: '',
	country: '',
	city: '',
	search: '',
	limit: '25',
}

export default function ResourceList({ data }: { data: ResourceResponse }) {
	// Localization
	const t = useTranslations('filters')

	// Redux
	const query = useAppSelector((state) => state.resourceQuery)
	const { countryFilter, stateFilter, cityFilter, searchFilter } = query
	const dispatch = useAppDispatch()
	const [selectedSort, setSelectedSort] = useState<SortOptions | null>(
		resourceSortOptions[2],
	)

	// State
	const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false)

	const [queryParams, setQueryParams] = useState(defaultParams)

	const updateParams = (action: 'apply' | 'clear') => {
		if (action === 'clear') {
			dispatch(clearResourceFilters())
			setSelectedSort(resourceSortOptions[2])
			setQueryParams(defaultParams)
			return
		}
		dispatch(
			updateResourceActiveFilters([stateFilter, countryFilter, cityFilter]),
		)
		setQueryParams({
			sort: selectedSort?.value,
			state: stateFilter?.value || '',
			country: countryFilter?.value || '',
			city: cityFilter?.value || '',
			search: searchFilter || '',
			limit: '25',
		})
	}

	const {
		items: resources,
		isLoading,
		failed,
		retry,
	} = useInfiniteScroll({
		fetchData: fetchResources,
		queryParams,
		initialData: { items: data.resources, total: Number(data.total) },
	})

	// Filtering Options
	const cityOptions = useMemo(
		() => getCityOptions(data?.cities ?? []),
		[data?.cities],
	)
	const stateOptions = useMemo(
		() => getStateOptions(data?.states ?? []),
		[data?.states],
	)

	return (
		<div data-testid='ResourceListTest' className='w-full'>
			<div className='mx-auto max-w-2xl sm:px-6 lg:max-w-7xl lg:px-8'>
				<div className='flex w-full justify-end px-4 lg:hidden'>
					<ButtonLight type='button' onClick={() => setMobileFiltersOpen(true)}>
						{t('title')}
					</ButtonLight>
				</div>
				<div className='mx-auto max-w-2xl lg:max-w-7xl'>
					<div className='flex lg:flex-row lg:gap-2 lg:divide-x lg:divide-gray-200'>
						<ResourceMobileFilters
							mobileFiltersOpen={mobileFiltersOpen}
							setMobileFiltersOpen={setMobileFiltersOpen}
							countryFilter={countryFilter}
							stateFilter={stateFilter}
							stateOptions={stateOptions}
							cityFilter={cityFilter}
							cityOptions={cityOptions}
							updateParams={updateParams}
						/>
						<ResourceFilters
							searchTitle={t('resources')}
							selectedSort={selectedSort}
							setSelectedSort={setSelectedSort}
							sortOptions={resourceSortOptions}
							countryFilter={countryFilter}
							stateFilter={stateFilter}
							cityFilter={cityFilter}
							cityOptions={cityOptions}
							stateOptions={stateOptions}
							resource
							loading={isLoading}
							updateParams={updateParams}
						/>

						<BrowseResults
							empty={!resources.length}
							isLoading={isLoading}
							failed={failed}
							retry={retry}
						>
							<InfiniteScroll data={resources} isLoading={isLoading} />
						</BrowseResults>
					</div>
				</div>
			</div>
		</div>
	)
}
