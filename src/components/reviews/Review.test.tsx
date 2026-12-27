/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent } from '@/test-utils'
import { fetchReviews } from '@/util/helpers/fetchReviews'
import '@testing-library/jest-dom'
import Review from './Review'
import { axe, toHaveNoViolations } from 'jest-axe'
import { Provider } from 'react-redux'
import { store } from '@/redux/store'
import { Auth0Provider } from '@auth0/nextjs-auth0/client'
import ModalProvider from '../modal/ModalProvider'
expect.extend(toHaveNoViolations)

jest.mock('@/util/helpers/fetchReviews', () => ({
	fetchReviews: jest.fn().mockResolvedValue({
		total: 1,
		items: [
			{
				id: 1,
				landlord: 'John Doe',
				country_code: 'US',
				city: 'New York',
				state: 'NY',
				zip: '10001',
				review: 'Great place to live!',
				repair: 5,
				health: 4,
				stability: 5,
				privacy: 4,
				respect: 5,
				date_added: new Date(),
				flagged: false,
				flagged_reason: '',
				admin_approved: true,
				admin_edited: false,
				rent: 2000,
				moderation_reason: null,
				moderator: null,
			},
		],
	}),
}))

jest.mock('@/util/helpers/fetchFilterOptions', () => ({
	fetchFilterOptions: jest.fn().mockResolvedValue({
		countries: [],
		states: [],
		cities: [],
		zips: [],
	}),
}))

jest.mock('../map/Map', () => {
	return {
		__esModule: true,
		default: () => <div>Map</div>,
	}
})

describe('Review Component', () => {
	it('Should not have a11y violation', async () => {
		const { container } = render(
			<Provider store={store}>
				<Auth0Provider>
					<ModalProvider>
						<Review view={undefined} setLocationOpen={jest.fn()} />
					</ModalProvider>
				</Auth0Provider>
			</Provider>,
		)
		const result = await axe(container)
		expect(result).toHaveNoViolations()
	})
})

it('offers a retry when reviews fail and a separate empty state on success', async () => {
	jest
		.mocked(fetchReviews)
		.mockRejectedValueOnce(new Error('offline'))
		.mockResolvedValueOnce({ items: [], total: 0 })
	render(<Review view={undefined} setLocationOpen={jest.fn()} />)
	await screen.findByRole('alert')
	expect(screen.queryByText('filters.no-results')).not.toBeInTheDocument()
	fireEvent.click(screen.getByText('filters.retry'))
	await screen.findByText('filters.no-results')
})
