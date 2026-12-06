/**
 * @jest-environment jsdom
 */

import React from 'react'
import { render, screen } from '@/test-utils'
import '@testing-library/jest-dom'
import { axe, toHaveNoViolations } from 'jest-axe'
import LandlordBanner from './LandlordBanner'
expect.extend(toHaveNoViolations)

describe('LandlordBanner', () => {
	const message = 'This is a suspicious landlord message'
	it('renders the landlord message', () => {
		render(<LandlordBanner message={message} />)

		const messageElement = screen.getByText(
			'This is a suspicious landlord message',
		)
		expect(messageElement).toBeInTheDocument()
	})
	it('Should not have a11y violation', async () => {
		const { container } = render(<LandlordBanner message={message} />)
		const result = await axe(container)
		expect(result).toHaveNoViolations()
	})
})
