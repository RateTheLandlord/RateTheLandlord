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

	test('tracks saved, replaced and cleared values without enforcing the soft limit', () => {
		const { rerender } = render(<LargeTextInput {...mockProps} />)
		const field = screen.getByRole('textbox', { name: mockProps.title })
		expect(field).toHaveValue(mockProps.value)
		expect(field).not.toHaveAttribute('maxlength')
		rerender(<LargeTextInput {...mockProps} value='Replacement' />)
		expect(field).toHaveValue('Replacement')
		rerender(<LargeTextInput {...mockProps} value='' />)
		expect(field).toHaveValue('')
		expect(screen.queryByTestId('error-text')).not.toBeInTheDocument()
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
