/**
 * @jest-environment jsdom
 */
import { act, fireEvent, render, screen, within, waitFor } from '@/test-utils'
import '@testing-library/jest-dom'
import ResourceList from './ResourceList'
import { Country } from '@/types/ReviewTypes'
import {
	clearResourceFilters,
	updateResourceCountry,
	updateResourceCity,
	updateResourceState,
} from '@/redux/resourceQuery/resourceQuerySlice'
import { Provider } from 'react-redux'
import { store } from '@/redux/store'
import { ResourceResponse } from '@/util/interfaces/Interfaces'
import { sortOptions } from '@/util/helpers/filterOptions'
import { axe, toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)

// Mock data
const mockData: ResourceResponse = {
	resources: [],
	total: '0',
	countries: [],
	states: [],
	cities: [],
	limit: 1,
}

describe('ResourceList Component', () => {
	it('renders without crashing', () => {
		render(
			<Provider store={store}>
				<ResourceList data={mockData} />
			</Provider>,
		)
		expect(screen.getByTestId('ResourceListTest')).toBeInTheDocument()
	})

	it('filters sort options correctly', () => {
		const filteredSortOptions = sortOptions.filter((r) => r.id < 5)
		expect(filteredSortOptions.length).toBeLessThanOrEqual(sortOptions.length)
	})
	it('Should not have a11y violation', async () => {
		const { container } = render(
			<Provider store={store}>
				<ResourceList data={mockData} />
			</Provider>,
		)
		const result = await axe(container)
		expect(result).toHaveNoViolations()
	})
})

const originalFetch = globalThis.fetch
const fetchPage = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()

function card(id: number) {
	return {
		id,
		name: 'Tenant service ' + id,
		city: 'Toronto',
		state: 'Ontario',
		country_code: Country.CA,
		description: 'Legal support',
		href: '#',
		date_added: null,
	}
}
function page(id: number, total = '3') {
	return {
		ok: true,
		json: () => Promise.resolve({ resources: [card(id)], total }),
	} as Response
}
const first = { ...mockData, resources: [card(1)], total: '3', limit: 25 }

function applyFilter() {
	fireEvent.change(screen.getByPlaceholderText('filters.resources'), {
		target: { value: 'housing' },
	})
	fireEvent.click(screen.getByTestId('submit-button-1'))
}

describe('resource pagination', () => {
	beforeEach(() => {
		globalThis.fetch = fetchPage.mockReset()
	})
	afterEach(() => {
		globalThis.fetch = originalFetch
		store.dispatch(clearResourceFilters())
	})

	it('keeps the server page, reserves each subsequent page once and stops at the total', async () => {
		fetchPage.mockResolvedValueOnce(page(2)).mockResolvedValueOnce(page(3))
		render(<ResourceList data={first} />)
		expect(screen.getByText('Tenant service 1')).toBeVisible()
		expect(fetchPage).not.toHaveBeenCalled()
		fireEvent.scroll(window)
		fireEvent.scroll(window)
		await screen.findByText('Tenant service 2')
		expect(fetchPage).toHaveBeenCalledTimes(1)
		fireEvent.scroll(window)
		await screen.findByText('Tenant service 3')
		fireEvent.scroll(window)
		expect(
			fetchPage.mock.calls.map(
				([, init]) =>
					(
						JSON.parse(init?.body as string) as {
							queryParams: { page: number }
						}
					).queryParams.page,
			),
		).toEqual([2, 3])
		expect(screen.getAllByText(/^Tenant service/)).toHaveLength(3)
	})

	it('ignores a late second page after a new search', async () => {
		let resolve!: (value: Response) => void
		fetchPage
			.mockReturnValueOnce(
				new Promise<Response>((done) => {
					resolve = done
				}),
			)
			.mockResolvedValueOnce(page(4, '1'))
		render(<ResourceList data={first} />)
		fireEvent.scroll(window)
		applyFilter()
		await screen.findByText('Tenant service 4')
		await act(async () => {
			resolve(page(2))
			await Promise.resolve()
		})
		expect(screen.queryByText('Tenant service 1')).not.toBeInTheDocument()
		expect(screen.queryByText('Tenant service 2')).not.toBeInTheDocument()
		fireEvent.scroll(window)
		expect(fetchPage).toHaveBeenCalledTimes(2)
	})

	it('keeps page one, pauses automatic loading on failure and retries page two', async () => {
		fetchPage
			.mockResolvedValueOnce({ ok: false, status: 429 } as Response)
			.mockResolvedValueOnce(page(2, '2'))
		render(<ResourceList data={first} />)
		fireEvent.scroll(window)
		await screen.findByRole('alert')
		expect(screen.getByText('Tenant service 1')).toBeVisible()
		fireEvent.scroll(window)
		expect(fetchPage).toHaveBeenCalledTimes(1)
		fireEvent.click(screen.getByText('filters.retry'))
		await screen.findByText('Tenant service 2')
		expect(fetchPage.mock.calls[1]).toEqual(fetchPage.mock.calls[0])
		expect(screen.queryByRole('alert')).not.toBeInTheDocument()
	})

	it('only shows an empty search after a successful response', async () => {
		fetchPage
			.mockRejectedValueOnce(new Error('offline'))
			.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve({ resources: [], total: '0' }),
			} as Response)
		render(<ResourceList data={first} />)
		applyFilter()
		await screen.findByRole('alert')
		expect(screen.queryByText('filters.no-results')).not.toBeInTheDocument()
		fireEvent.click(screen.getByText('filters.retry'))
		await screen.findByText('filters.no-results')
		expect(screen.queryByRole('alert')).not.toBeInTheDocument()
	})

	it.each(['desktop', 'mobile'])(
		'clears the applied search, location and sort on %s',
		async (mode) => {
			const location = { id: 1, name: 'Toronto', value: 'Toronto' }
			store.dispatch(
				updateResourceCountry({ id: 1, name: 'Canada', value: 'CA' }),
			)
			store.dispatch(
				updateResourceState({ id: 1, name: 'Ontario', value: 'ON' }),
			)
			store.dispatch(updateResourceCity(location))
			fetchPage
				.mockResolvedValueOnce(page(4, '1'))
				.mockResolvedValueOnce(page(5, '1'))
			render(<ResourceList data={first} />)
			fireEvent.click(screen.getByRole('button', { name: 'Select Sort' }))
			fireEvent.click(
				await screen.findByRole('option', { name: 'sort.oldest' }),
			)
			applyFilter()
			await screen.findByText('Tenant service 4')
			expect(
				JSON.parse(fetchPage.mock.calls[0][1]?.body as string),
			).toMatchObject({
				queryParams: {
					search: 'housing',
					sort: 'old',
					city: 'Toronto',
					state: 'ON',
					country: 'CA',
				},
			})
			if (mode === 'mobile') {
				fireEvent.click(
					screen.getByText('filters.title', { selector: 'button' }),
				)
				const drawer = await screen.findByRole('dialog')
				fireEvent.click(within(drawer).getByText('filters.clear'))
				await waitFor(() =>
					expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
				)
			} else {
				fireEvent.click(screen.getByText('filters.clear'))
			}
			await screen.findByText('Tenant service 5')
			expect(screen.queryByText('Tenant service 4')).not.toBeInTheDocument()
			expect(screen.getByPlaceholderText('filters.resources')).toHaveValue('')
			expect(
				screen.getByRole('button', { name: 'Select Sort' }),
			).toHaveTextContent('sort.newest')
			expect(store.getState().resourceQuery).toMatchObject({
				countryFilter: null,
				cityFilter: null,
				stateFilter: null,
				activeFilters: null,
			})
			expect(JSON.parse(fetchPage.mock.calls[1][1]?.body as string)).toEqual({
				queryParams: {
					page: 1,
					limit: '25',
					search: '',
					sort: 'new',
					city: '',
					state: '',
					country: '',
				},
			})
		},
	)
})
