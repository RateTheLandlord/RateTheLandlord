/**
 * @jest-environment jsdom
 */
import { render, screen } from '@/test-utils'
import '@testing-library/jest-dom'
import LargeTextInput from './LargeTextInput'
import { axe, toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)

describe('LargeTextInput Component', () => {
	const mockProps = {
		title: 'Input Title',
		id: 'inputId',
		value: 'Sample Value',
		setValue: jest.fn(),
		rows: 4,
		placeHolder: 'Placeholder',
		testid: 'inputTestId',
		length: 10,
		limitText: 'Character Limit Exceeded',
	}

	test('renders LargeTextInput component', () => {
		render(
			<LargeTextInput
				title={mockProps.title}
				id={mockProps.id}
				value={mockProps.value}
				setValue={mockProps.setValue}
				rows={mockProps.rows}
				placeHolder={mockProps.placeHolder}
				testid={mockProps.testid}
				length={mockProps.length}
				limitText={mockProps.limitText}
			/>,
		)

		// Ensure that the component is rendered with the provided title, value, and id
		expect(screen.getByText(mockProps.title)).toBeInTheDocument()
		expect(screen.getByTestId(mockProps.testid)).toBeInTheDocument()
	})

	test('displays limit text and applies error styling when length limit is exceeded', () => {
		render(
			<LargeTextInput
				id={mockProps.id}
				title={mockProps.title}
				value='Sample Value Exceeding Limit'
				setValue={mockProps.setValue}
				rows={mockProps.rows}
				placeHolder={mockProps.placeHolder}
				testid={mockProps.testid}
				length={mockProps.length}
				limitText={mockProps.limitText}
			/>,
		)

		// Ensure that the limit text is displayed
		expect(screen.getByText(mockProps.limitText)).toBeInTheDocument()

		// Ensure that the component has error styling
		const textareaElement = screen.getByTestId('error-text')
		expect(textareaElement).toHaveClass('text-red-400')
	})

	it('Should not have a11y violation', async () => {
		const { container } = render(
			<LargeTextInput
				title={mockProps.title}
				id={mockProps.id}
				value={mockProps.value}
				setValue={mockProps.setValue}
				rows={mockProps.rows}
				placeHolder={mockProps.placeHolder}
				testid={mockProps.testid}
				length={mockProps.length}
				limitText={mockProps.limitText}
			/>,
		)
		const result = await axe(container)
		expect(result).toHaveNoViolations()
	})
})
