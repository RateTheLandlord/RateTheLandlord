/**
 * @jest-environment jsdom
 */
import { render, screen } from '@/test-utils'
import '@testing-library/jest-dom'
import ResourceMobileFilters from './ResourceMobileFilters'
import { axe, toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)

describe('ResourceMobileFilters', () => {
	const defaultProps = {
		mobileFiltersOpen: true,
		setMobileFiltersOpen: jest.fn(),
		countryFilter: null,
		stateFilter: null,
		cityFilter: null,
		cityOptions: [],
		stateOptions: [],
		updateParams: jest.fn(),
	}

	it('Should not have a11y violation', async () => {
		render(<ResourceMobileFilters {...defaultProps} />)
		const result = await axe(
			screen.getByRole('dialog', { name: 'filters.title' }),
		)
		expect(result).toHaveNoViolations()
	})
})
