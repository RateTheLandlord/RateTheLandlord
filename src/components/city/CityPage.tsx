'use client'

import { useMemo, useState } from 'react'
import { SortOptions } from '@/util/interfaces/Interfaces'
import ButtonLight from '../ui/ButtonLight'
import { sortOptions } from '@/util/helpers/filterOptions'
import AdsComponent, { AD_UNITS } from '../adsense/Adsense'
import CityFilters from './CityFilters'
import CityMobileFilters from './CityMobileFilters'
import { getZipOptions } from '../reviews/functions'
import { clearReviewFilters } from '@/redux/query/querySlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import BrowseResults from '../ui/BrowseResults'
import useInfiniteScroll from '@/util/hooks/useInfiniteScroll'
import { fetchReviews } from '@/util/helpers/fetchReviews'
import CityInfo from './CityInfo'
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react'
import AnalyticsComponent from '../analytics/Analytics'
import { ICityReviews } from '@/lib/review/types/Review'
import { useTranslations } from 'next-intl'
import ReviewTable from '../reviews/ReviewTable'

interface IProps {
	city: string
	state: string
	country: string
	data: ICityReviews
}

const CityPage = ({ city, state, country, data }: IProps) => {
	// Localization
	const t = useTranslations('reviews')

	// State
	const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false)
	const [selectedSort, setSelectedSort] = useState<SortOptions | null>(
		sortOptions[2],
	)
	const [selectedIndex, setSelectedIndex] = useState(0)

	// Redux
	const dispatch = useAppDispatch()
	const query = useAppSelector((state) => state.query)
	const { zipFilter, searchFilter } = query

	const defaults = {
		sort: sortOptions[2].value,
		state,
		country,
		city,
		zip: '',
		search: '',
		limit: '25',
	}
	const [queryParams, setQueryParams] = useState({
		...defaults,
		zip: zipFilter?.value || '',
		search: searchFilter || '',
	})

	const updateParams = (action: 'apply' | 'clear') => {
		if (action === 'clear') {
			dispatch(clearReviewFilters())
			setSelectedSort(sortOptions[2])
			setQueryParams(defaults)
			return
		}
		setQueryParams({
			...defaults,
			sort: selectedSort?.value,
			zip: zipFilter?.value || '',
			search: searchFilter || '',
		})
	}

	const {
		items: reviews,
		isLoading: isLoadingHook,
		failed,
		retry,
	} = useInfiniteScroll({
		fetchData: fetchReviews,
		queryParams,
		offset: 150,
	})

	const zipOptions = useMemo(
		() => getZipOptions(data?.zips ?? []),
		[data?.zips],
	)
	return (
		<div data-testid='city-page' className='mt-3 w-full px-2 md:px-0'>
			<AdsComponent slot={AD_UNITS.CITIES} />
			<div className='mx-auto mt-5 flex max-w-2xl flex-col gap-3 lg:max-w-7xl'>
				<CityInfo
					city={city}
					state={state}
					country={country}
					average={data.average}
					total={data.total}
					averages={data.catAverages}
				/>
			</div>
			<div className='mt-2 flex w-full justify-end px-4 lg:hidden'>
				<ButtonLight type='button' onClick={() => setMobileFiltersOpen(true)}>
					{t('filters')}
				</ButtonLight>
			</div>
			<div className='mx-auto max-w-2xl lg:max-w-7xl'>
				<TabGroup
					selectedIndex={selectedIndex}
					onChange={setSelectedIndex}
					as='div'
					className='w-full'
				>
					<TabList className='flex w-full justify-center gap-4 border-b p-3'>
						<Tab className='border-b-2 border-transparent px-1 pb-2 text-3xl font-medium whitespace-nowrap text-gray-500 hover:border-gray-300 hover:text-gray-700 focus:outline-none data-selected:border-indigo-500 data-selected:text-indigo-600'>
							{t('reviews')}
						</Tab>
						<Tab className='border-b-2 border-transparent px-1 pb-2 text-3xl font-medium whitespace-nowrap text-gray-500 hover:border-gray-300 hover:text-gray-700 focus:outline-none data-selected:border-indigo-500 data-selected:text-indigo-600'>
							<div className='flex flex-row gap-1'>
								<p>{t('analytics')}</p>
								<div className='flex h-full flex-col justify-start'>
									<span className='inline-flex items-center rounded-md bg-teal-50 px-1.5 py-0.5 text-xs font-medium text-gray-600 ring-1 ring-teal-500/10 ring-inset'>
										{t('beta')}
									</span>
								</div>
							</div>
						</Tab>
					</TabList>
					<TabPanels>
						<TabPanel>
							<div className='flex lg:flex-row lg:gap-2 lg:divide-x lg:divide-gray-200'>
								<CityMobileFilters
									mobileFiltersOpen={mobileFiltersOpen}
									setMobileFiltersOpen={setMobileFiltersOpen}
									zipFilter={zipFilter}
									zipOptions={zipOptions}
									updateParams={updateParams}
								/>
								<CityFilters
									selectedSort={selectedSort}
									setSelectedSort={setSelectedSort}
									sortOptions={sortOptions}
									zipFilter={zipFilter}
									zipOptions={zipOptions}
									updateParams={updateParams}
									loading={isLoadingHook}
								/>
								<BrowseResults
									empty={!reviews.length}
									isLoading={isLoadingHook}
									failed={failed}
									retry={retry}
								>
									<ReviewTable data={reviews} isLoading={isLoadingHook} />
								</BrowseResults>
							</div>
						</TabPanel>
						<TabPanel>
							<AnalyticsComponent queryParams={queryParams} source='city' />
						</TabPanel>
					</TabPanels>
				</TabGroup>
			</div>
		</div>
	)
}

export default CityPage
