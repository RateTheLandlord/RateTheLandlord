/**
 * @jest-environment jsdom
 */
import React from 'react'
import { render } from '@/test-utils'
import { axe, toHaveNoViolations } from 'jest-axe'
import AnalyticsComponent from './Analytics'
import { ISortOptions } from '../reviews/Review'
import { FetchResponseError } from '@/util/helpers/fetcher'
import useSWR from 'swr'
expect.extend(toHaveNoViolations)

const capture = jest.fn()
jest.mock('posthog-js', () => ({
	capture: (...args: unknown[]) => {
		capture(...args)
	},
}))
jest.mock('swr', () => jest.fn(() => ({})))

const mockData = {
	sort: 'az' as ISortOptions,
	state: 'on',
	country: 'ca',
	city: 'toronto',
	zip: 'h0h0h0',
	search: '',
	limit: '1000',
}

it('Should not have a11y violation', async () => {
	const { container } = render(<AnalyticsComponent queryParams={mockData} />)
	const result = await axe(container)
	expect(result).toHaveNoViolations()
})

it('records a city analytics failure once across retries and records recovery', () => {
	capture.mockClear()
	let error: Error | undefined = new FetchResponseError(500)
	const chartData = {
		avgRatingChartData: [{ review_date: 'Nov 29, 2026', metric: null }],
		medianChartData: [],
	}
	const summary = {
		avgRatingT90: 0,
		avgRatingT180: 0,
		avgRatingT365: 0,
		medianRentT90: 0,
		medianRentT180: 0,
		medianRentT365: 0,
	}
	;(useSWR as jest.Mock).mockImplementation(([url]: [string]) =>
		url.endsWith('-chart')
			? { data: chartData }
			: { error, data: error ? undefined : summary },
	)

	const { rerender } = render(
		<AnalyticsComponent queryParams={mockData} source='city' />,
	)
	error = new FetchResponseError(500)
	rerender(<AnalyticsComponent queryParams={mockData} source='city' />)
	expect(
		capture.mock.calls.filter(
			([event]) => event === 'reviews_analytics_load_error',
		),
	).toHaveLength(1)
	expect(capture).toHaveBeenCalledWith('reviews_analytics_viewed', {
		source: 'city',
		tab: 'analytics',
	})
	expect(capture).toHaveBeenCalledWith(
		'reviews_analytics_load_error',
		expect.objectContaining({ source: 'city', main_status_code: 500 }),
	)

	error = undefined
	rerender(<AnalyticsComponent queryParams={mockData} source='city' />)
	expect(capture).toHaveBeenCalledWith('reviews_analytics_loaded', {
		source: 'city',
		has_rating_data: false,
		has_rent_data: false,
	})
})
