import Spinner from '@/components/ui/Spinner'
import {
	AnalyticsChartResponse,
	AnalyticsResponse,
} from '@/lib/analytics/types'
import { FetchResponseError, fetchWithBody } from '@/util/helpers/fetcher'
import { AnalyticsResponseInterface } from '@/util/interfaces/Interfaces'
import { useTranslations } from 'next-intl'
import posthog from 'posthog-js'
import { useEffect, useRef, useState } from 'react'
import {
	Label,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts'
import type { TooltipContentProps } from 'recharts'
import useSWR from 'swr'
import { ISortOptions } from '../reviews/Review'
import RatingStars from '../ui/RatingStars'
import Sidebar from './components/Sidebar'

interface QueryParams {
	sort: ISortOptions
	state: string
	country: string
	city: string
	zip: string
	search: string
	limit: string
}

interface AnalyticProps {
	queryParams: QueryParams
	source?: 'reviews' | 'city'
}

type SelectedMetric = 'rating' | 'median'

const AnalyticsComponent = ({
	queryParams,
	source = 'reviews',
}: AnalyticProps) => {
	const t = useTranslations('analytics')

	const [selectedMetric, setSelectedMetric] = useState<SelectedMetric>('rating')

	const { data, error } = useSWR<AnalyticsResponse, Error>(
		['/api/review/review-analytics', { queryParams }],
		fetchWithBody,
	)

	const { data: chartData, error: chartDataError } = useSWR<
		AnalyticsChartResponse,
		Error
	>(['/api/review/review-analytics-chart', { queryParams }], fetchWithBody)
	const queryKey = JSON.stringify(queryParams)
	const lastView = useRef<string | null>(null)
	const trackedOutcome = useRef({ queryKey, loaded: false, failed: false })

	const isMedianSelected = selectedMetric === 'median'

	const activeChartData: AnalyticsResponseInterface[] = isMedianSelected
		? chartData?.medianChartData || []
		: chartData?.avgRatingChartData || []

	const medianValues =
		chartData?.medianChartData
			?.map(({ metric }) => metric)
			.filter(
				(metric): metric is number =>
					typeof metric === 'number' && Number.isFinite(metric),
			) || []

	const maxY = isMedianSelected
		? medianValues.length > 0
			? Math.max(...medianValues) + 500
			: 500
		: 5

	const yAxisLabel = isMedianSelected ? t('median-rent') : t('avg-rating')

	const chartLabel = isMedianSelected ? t('median-reported') : t('avg-landlord')

	const handleClick = (metric: string) => {
		const selected = metric === 'median' ? 'median' : 'rating'

		if (selected === selectedMetric) return

		posthog.capture('reviews_analytics_metric_selected', {
			metric: selected,
			source,
		})

		setSelectedMetric(selected)
	}
	useEffect(() => {
		if (lastView.current === source) return
		lastView.current = source
		posthog.capture('reviews_analytics_viewed', { source, tab: 'analytics' })
	}, [source])

	useEffect(() => {
		if (trackedOutcome.current.queryKey !== queryKey) {
			trackedOutcome.current = { queryKey, loaded: false, failed: false }
		}
		const tracked = trackedOutcome.current
		if ((error || chartDataError) && !tracked.failed) {
			tracked.failed = true
			posthog.capture('reviews_analytics_load_error', {
				source,
				main_request_failed: Boolean(error),
				chart_request_failed: Boolean(chartDataError),
				main_status_code:
					error instanceof FetchResponseError ? error.status : undefined,
				chart_status_code:
					chartDataError instanceof FetchResponseError
						? chartDataError.status
						: undefined,
			})
		}
		if (!error && !chartDataError && data && chartData && !tracked.loaded) {
			tracked.loaded = true
			posthog.capture('reviews_analytics_loaded', {
				source,
				has_rating_data:
					chartData.avgRatingChartData?.some(({ metric }) => metric != null) ??
					false,
				has_rent_data:
					chartData.medianChartData?.some(({ metric }) => metric != null) ??
					false,
			})
		}
	}, [error, chartDataError, data, chartData, queryKey, source])

	const CustomTooltip = ({ active, payload, label }: TooltipContentProps) => {
		const value = Number(payload?.[0]?.value)

		if (!active || !payload?.length || !Number.isFinite(value)) {
			return null
		}
		if (!isMedianSelected) {
			return (
				<div className='custom-tooltip border-primary rounded-lg border-4 bg-gray-100'>
					<p className='label pt-2 pr-2 pl-2'>{t('avg-landlord-as-of')}</p>
					<p className='label pr-2 pl-2 text-center'>{label}:</p>
					<div className='flex justify-center'>
						<div className='label pb-2'>
							<RatingStars
								testid='AnalyticsTooltipRatingsStars'
								value={Math.floor(value)}
							/>
						</div>
					</div>
				</div>
			)
		}

		return (
			<div className='custom-tooltip border-primary rounded-lg border-4 bg-gray-100'>
				<p className='label pt-2 pr-2 pl-2'>{t('median-rent-as-of')}</p>
				<p className='label pl-2 text-center'>{label}:</p>
				<p className='label justify-center text-center text-xl'>
					${Math.round(value).toLocaleString()}
				</p>
			</div>
		)
	}
	if (error || chartDataError) {
		return (
			<div className='flex w-full justify-center'>
				<h4>Oops, we&apos;ve encountered an error... Sorry!</h4>
			</div>
		)
	}

	if (!data) {
		return <Spinner />
	}

	return (
		<div className='grid w-full grid-cols-1 gap-2 bg-gray-50 lg:grid-cols-[3fr_1fr]'>
			<div className='flex-1 lg:hidden'>
				<Sidebar data={data} handleClick={handleClick} />
			</div>

			<div className='flex-1 lg:w-[100%]'>
				<div className='hidden h-4 lg:block'></div>

				<div className='border-primary h-158 rounded-lg border-4 bg-white lg:p-4'>
					<ResponsiveContainer width='100%' height='100%'>
						<LineChart
							data={activeChartData}
							margin={{
								top: 5,
								right: 20,
								left: 10,
								bottom: 5,
							}}
						>
							<XAxis dataKey='review_date' height={50}>
								<Label
									value='Last 365 Days'
									position='insideBottom'
									offset={0}
								/>
								<Label
									value={chartLabel}
									position='insideBottom'
									offset={560}
								/>
							</XAxis>

							<YAxis type='number' domain={[0, maxY]} dataKey='metric'>
								<Label
									value={yAxisLabel}
									position='insideLeft'
									offset={0}
									angle={-90}
								/>
							</YAxis>

							<Tooltip content={CustomTooltip} />

							<Line
								type='monotone'
								dataKey='metric'
								stroke='#8884d8'
								activeDot={{ r: 8 }}
							/>
						</LineChart>
					</ResponsiveContainer>
				</div>
			</div>

			<div className='hidden lg:block lg:flex-1'>
				<div className='h-5'></div>

				<div
					className='border-primary h-[47%] rounded-lg border-4 bg-white p-4 hover:cursor-pointer hover:opacity-70 hover:shadow-lg'
					onClick={() => handleClick('rating')}
				>
					<div className='flex justify-center pt-2 pb-4 text-center'>
						<div>
							<p className='bold text-xl underline'>{t('average-rating')}</p>
							<div className='text-center text-xs'>({t('select-filter')})</div>
						</div>
					</div>

					<div className='grid w-full grid-rows-3 gap-2'>
						<div className='border-primary bg-primary/5 flex h-16 flex-col items-center justify-center rounded-lg border text-lg'>
							<div>{t('last-90')}</div>
							<div>
								<RatingStars
									testid='Analytics90DayRatingStar'
									value={Math.floor(data.avgRatingT90)}
								/>
							</div>
						</div>

						<div className='border-primary bg-primary/5 flex flex-col items-center justify-center rounded-lg border text-lg'>
							<div>{t('last-180')}</div>
							<RatingStars
								testid='Analytics180DayRatingStar'
								value={Math.floor(data.avgRatingT180)}
							/>
						</div>

						<div className='border-primary bg-primary/5 flex flex-col items-center justify-center rounded-lg border text-lg'>
							<div>{t('last-365')}</div>
							<RatingStars
								testid='Analytics365DayRatingStar'
								value={Math.floor(data.avgRatingT365)}
							/>
						</div>
					</div>
				</div>

				<div className='h-2'></div>

				<div
					className='border-primary h-[47%] rounded-lg border-4 bg-white p-4 hover:cursor-pointer hover:opacity-70 hover:shadow-lg'
					onClick={() => handleClick('median')}
				>
					<div className='flex justify-center pt-2 pb-4 text-center'>
						<div>
							<p className='bold text-xl underline'>{t('median-reported')}</p>
							<div className='text-center text-xs'>({t('select-filter')})</div>
						</div>
					</div>

					<div className='grid w-full grid-rows-3 gap-2'>
						<div className='border-primary bg-primary/5 flex h-16 flex-col items-center justify-center rounded-lg border text-lg'>
							<div>{t('last-90')}</div>
							<div>
								$
								{data.medianRentT90
									.toString()
									.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
							</div>
						</div>

						<div className='border-primary bg-primary/5 flex flex-col items-center justify-center rounded-lg border text-lg'>
							<div>{t('last-180')}</div>$
							{data.medianRentT180
								.toString()
								.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
						</div>

						<div className='border-primary bg-primary/5 flex flex-col items-center justify-center rounded-lg border text-lg'>
							<div>{t('last-365')}</div>$
							{data.medianRentT365
								.toString()
								.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

export default AnalyticsComponent
