'use client'

import { useMemo } from 'react'
import AdsComponent, { AD_UNITS } from '../adsense/Adsense'
import BrowseResults from '../ui/BrowseResults'
import useInfiniteScroll from '@/util/hooks/useInfiniteScroll'
import { fetchReviews } from '@/util/helpers/fetchReviews'
import ZipInfo from './ZipInfo'
import { IZipReviews } from '@/lib/review/types/Review'
import ReviewTable from '../reviews/ReviewTable'
import { ISortOptions } from '../reviews/Review'

interface IProps {
	city: string
	state: string
	country: string
	data: IZipReviews
	zip: string
}

const ZipPage = ({ city, state, country, zip, data }: IProps) => {
	const queryParams = useMemo<{
		sort: ISortOptions
		state: string
		country: string
		city: string
		zip: string
		search: string
		limit: string
	}>(() => {
		return {
			sort: 'new',
			state,
			country,
			city,
			zip,
			search: '',
			limit: '25',
		}
	}, [city, state, country, zip])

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
	return (
		<>
			<div className='w-full px-2 md:px-0'>
				<AdsComponent slot={AD_UNITS.ZIP} />
				<div className='mx-auto mt-5 flex max-w-2xl flex-col gap-3 lg:max-w-7xl'>
					<ZipInfo
						city={city}
						state={state}
						country={country}
						average={data.average}
						total={data.total}
						averages={data.catAverages}
						zip={zip}
					/>
				</div>

				<div className='mx-auto max-w-2xl lg:max-w-7xl'>
					<div className='flex lg:flex-row lg:gap-2 lg:divide-x lg:divide-gray-200'>
						<BrowseResults
							empty={!reviews.length}
							isLoading={isLoadingHook}
							failed={failed}
							retry={retry}
						>
							<ReviewTable data={reviews} isLoading={isLoadingHook} />
						</BrowseResults>
					</div>
				</div>
			</div>
		</>
	)
}

export default ZipPage
