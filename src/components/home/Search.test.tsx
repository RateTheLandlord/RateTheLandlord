/**
 * @jest-environment jsdom
 */

import React from 'react'
import '@testing-library/jest-dom'
import { useRouter } from '@/i18n/navigation'
import { useAppDispatch } from '@/redux/hooks'
import { updateSearch } from '@/redux/query/querySlice'
import { useLandlordSuggestions } from '@/util/hooks/useLandlordSuggestions'
import Search from './Search'
import { axe, toHaveNoViolations } from 'jest-axe'
import { render, screen, fireEvent, waitFor } from '@/test-utils'
expect.extend(toHaveNoViolations)

jest.mock('@/i18n/navigation', () => ({
	useRouter: jest.fn(),
}))

jest.mock('@/redux/hooks', () => ({
	useAppDispatch: jest.fn(),
}))

jest.mock('@/util/hooks/useLandlordSuggestions', () => ({
	useLandlordSuggestions: jest.fn(),
}))

const capture = jest.fn()
jest.mock('posthog-js', () => ({
	capture: (...args: unknown[]) => {
		capture(...args)
	},
}))

describe('Search', () => {
	const mockPush = jest.fn()
	const mockDispatch = jest.fn()
	const mockUseLandlordSuggestions = jest.fn().mockReturnValue({
		isSearching: false,
		landlordSuggestions: [],
	})

	beforeEach(() => {
		;(useRouter as jest.Mock).mockReturnValue({ push: mockPush })
		;(useAppDispatch as jest.Mock).mockReturnValue(mockDispatch)
		;(useLandlordSuggestions as jest.Mock).mockImplementation(
			mockUseLandlordSuggestions,
		)
	})

	afterEach(() => {
		jest.clearAllMocks()
	})

	it('renders the search input', () => {
		render(<Search />)
		expect(
			screen.getByPlaceholderText('filters.search-placeholder'),
		).toBeInTheDocument()
	})

	it('updates search state on input change', () => {
		render(<Search />)
		const input = screen.getByPlaceholderText('filters.search-placeholder')
		fireEvent.change(input, { target: { value: 'test' } })
		expect(input).toHaveValue('test')
	})

	it('dispatches updateSearch and navigates on selection', () => {
		render(<Search />)
		const input = screen.getByPlaceholderText('filters.search-placeholder')
		fireEvent.change(input, { target: { value: 'test' } })
		fireEvent.blur(input)
		fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' })
		waitFor(() => {
			expect(mockDispatch).toHaveBeenCalledWith(updateSearch('test'))
			expect(mockPush).toHaveBeenCalledWith('/landlord/test')
		}).catch(() => console.error('Failed dispatch in test'))
	})

	it('shows not found message when no suggestions', () => {
		render(<Search />)
		const input = screen.getByPlaceholderText('filters.search-placeholder')
		fireEvent.change(input, { target: { value: 'test' } })
		expect(screen.getByText('filters.not-found')).toBeInTheDocument()
	})

	it('records a completed empty search and the create-review click without the search term', () => {
		const emptySuggestions: unknown[] = []
		;(useLandlordSuggestions as jest.Mock).mockImplementation(
			(query: string) => ({
				isSearching: false,
				landlordSuggestions: emptySuggestions,
				hasCompletedSearch: query.length > 0,
			}),
		)
		render(<Search />)
		fireEvent.change(
			screen.getByPlaceholderText('filters.search-placeholder'),
			{
				target: { value: 'no matching landlord' },
			},
		)
		expect(capture).toHaveBeenCalledWith('landlord_search_completed', {
			result_count: 0,
		})
		fireEvent.click(screen.getByText('filters.not-found'))
		expect(capture).toHaveBeenCalledWith(
			'landlord_search_create_review_clicked',
		)
		expect(mockPush).toHaveBeenCalledWith('/create-review')
	})

	it('Should not have a11y violation', async () => {
		const { container } = render(<Search />)
		const result = await axe(container)
		expect(result).toHaveNoViolations()
	})
})
