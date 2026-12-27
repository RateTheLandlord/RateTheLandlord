/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent } from '@/test-utils'
import CloseButton from './CloseButton'
import { axe } from 'jest-axe'

describe('CloseButton', () => {
	it('renders CloseButton component', () => {
		render(<CloseButton label='Fermer' onClick={() => {}} />)
		expect(screen.getByRole('button', { name: 'Fermer' })).toBeInTheDocument()
	})

	it('calls onClick when button is clicked', () => {
		const handleClick = jest.fn()
		render(<CloseButton label='Fermer' onClick={handleClick} />)
		const button = screen.getByRole('button')
		fireEvent.click(button)
		expect(handleClick).toHaveBeenCalledTimes(1)
	})
	it('Should not have a11y violation', async () => {
		const { container } = render(
			<CloseButton label='Fermer' onClick={() => {}} />,
		)
		const result = await axe(container)
		expect(result).toHaveNoViolations()
	})
})
