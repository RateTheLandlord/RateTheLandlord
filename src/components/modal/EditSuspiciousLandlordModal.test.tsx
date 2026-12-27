/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import EditSuspiciousLandlordModal from './EditSuspiciousLandlordModal'

it('allows a saved message to be cleared with no a11y violations', async () => {
	const user = userEvent.setup()
	render(
		<EditSuspiciousLandlordModal
			selectedSuspiciousLandlord={{
				landlord: 'Example',
				message: 'Saved message',
			}}
			onClose={jest.fn()}
		/>,
	)
	const message = screen.getByRole('textbox', { name: 'Message' })
	expect(message).toHaveValue('Saved message')
	await user.clear(message)
	expect(message).toHaveValue('')
	expect(await axe(document.body)).toHaveNoViolations()
})
