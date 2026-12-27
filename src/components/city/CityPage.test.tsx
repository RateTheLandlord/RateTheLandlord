/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent, within, waitFor } from '@/test-utils'
import CityPage from './CityPage'
import { updateZip, clearFilters } from '@/redux/query/querySlice'
import { Provider } from 'react-redux'
import { store } from '@/redux/store'
import { axe } from 'jest-axe'
import { ICityReviews } from '@/lib/review/types/Review'
import ModalProvider from '../modal/ModalProvider'

const mockData: ICityReviews = {
	reviews: [],
	average: 0,
	total: 0,
	catAverages: {
		avg_repair: 0,
		avg_health: 0,
		avg_stability: 0,
		avg_privacy: 0,
		avg_respect: 0,
	},

	zips: [],
}

describe('CityPage', () => {
	it('should render', () => {
		render(
			<Provider store={store}>
				<ModalProvider>
					<CityPage
						city='Test City'
						state='Test State'
						country='Test Country'
						data={mockData}
					/>
				</ModalProvider>
			</Provider>,
		)

		// Check if the sort option is rendered correctly
		expect(screen.getByTestId('city-page')).toBeInTheDocument()
	})
	it('Should not have a11y violation', async () => {
		const { container } = render(
			<Provider store={store}>
				<ModalProvider>
					<CityPage
						city='Test City'
						state='Test State'
						country='Test Country'
						data={mockData}
					/>
				</ModalProvider>
			</Provider>,
		)
		const result = await axe(container)
		expect(result).toHaveNoViolations()
	})
})

it('distinguishes an invalid response from an empty city search', async () => {
	const original = globalThis.fetch
	globalThis.fetch = jest
		.fn()
		.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) })
		.mockResolvedValueOnce({
			ok: true,
			json: () => Promise.resolve({ reviews: [], total: 0 }),
		})
	try {
		render(
			<CityPage city='Toronto' state='Ontario' country='CA' data={mockData} />,
		)
		await screen.findByRole('alert')
		expect(screen.queryByText('filters.no-results')).not.toBeInTheDocument()
		fireEvent.click(screen.getByText('filters.retry'))
		await screen.findByText('filters.no-results')
	} finally {
		globalThis.fetch = original
	}
})

it.each(['desktop', 'mobile'])(
	'clears an applied city search on %s and keeps the route location',
	async (mode) => {
		const original = globalThis.fetch
		const response = (reviews: unknown[]) =>
			({
				ok: true,
				json: () => Promise.resolve({ reviews, total: reviews.length }),
			}) as Response
		const fetcher = jest
			.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
			.mockResolvedValueOnce(response([]))
			.mockResolvedValueOnce(response([]))
			.mockResolvedValueOnce(
				response([
					{
						id: 1,
						landlord: 'Toronto landlord',
						city: 'Toronto',
						state: 'Ontario',
						country_code: 'CA',
						zip: 'M5V3A8',
						review: 'A restored result',
						repair: 3,
						stability: 3,
						respect: 3,
						health: 3,
						privacy: 3,
						date_added: new Date(),
					},
				]),
			)
		globalThis.fetch = fetcher
		store.dispatch(updateZip({ id: 1, name: 'M5V3A8', value: 'M5V3A8' }))
		try {
			render(
				<CityPage
					city='Toronto'
					state='Ontario'
					country='CA'
					data={mockData}
				/>,
			)
			await screen.findByText('filters.no-results')
			fireEvent.change(screen.getByRole('textbox'), {
				target: { value: 'keyword' },
			})
			fireEvent.click(screen.getByRole('button', { name: 'Select Sort' }))
			fireEvent.click(
				await screen.findByRole('option', { name: 'sort.oldest' }),
			)
			fireEvent.click(screen.getByTestId('submit-button-1'))
			await screen.findByText('filters.no-results')
			expect(
				JSON.parse(fetcher.mock.calls[1][1]?.body as string),
			).toMatchObject({
				queryParams: { sort: 'old', zip: 'M5V3A8', search: 'keyword' },
			})
			if (mode === 'mobile') {
				fireEvent.click(
					screen.getByText('reviews.filters', { selector: 'button' }),
				)
				const drawer = await screen.findByRole('dialog')
				fireEvent.click(within(drawer).getByText('reviews.clear'))
				await waitFor(() =>
					expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
				)
			} else {
				fireEvent.click(screen.getByText('reviews.clear'))
			}
			await screen.findByText('A restored result')
			expect(screen.getByRole('textbox')).toHaveValue('')
			expect(
				screen.getByRole('button', { name: 'Select Sort' }),
			).toHaveTextContent('sort.newest')
			expect(store.getState().query.zipFilter).toBeNull()
			expect(JSON.parse(fetcher.mock.calls[2][1]?.body as string)).toEqual({
				queryParams: {
					page: 1,
					limit: '25',
					search: '',
					zip: '',
					sort: 'new',
					city: 'Toronto',
					state: 'Ontario',
					country: 'CA',
				},
			})
		} finally {
			globalThis.fetch = original
			store.dispatch(clearFilters())
		}
	},
)
