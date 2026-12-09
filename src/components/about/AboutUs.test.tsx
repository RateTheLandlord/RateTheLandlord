/**
 * @jest-environment jsdom
 */
import { render, screen } from '@/test-utils'
import AboutUs from './AboutUs'
import { axe, toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)

test('renders about section with info items', () => {
	render(<AboutUs />)
	const aboutSection = screen.getByTestId('about-aboutus-1')
	expect(aboutSection).toBeInTheDocument()

	expect(screen.getByText('about.about-us.about')).toBeInTheDocument()
})

it('Should not have a11y violation', async () => {
	const { container } = render(<AboutUs />)
	const result = await axe(container)
	expect(result).toHaveNoViolations()
})
