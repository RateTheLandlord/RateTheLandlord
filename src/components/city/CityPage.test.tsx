/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent } from '@/test-utils'
import CityPage from './CityPage'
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
