/** @jest-environment jsdom */
import { useState } from 'react'
import { render, screen, waitFor, within } from '@/test-utils'
import '@testing-library/jest-dom'
import userEvent from '@testing-library/user-event'
import { axe, toHaveNoViolations } from 'jest-axe'
import en from '@/messages/en-CA/filters.json'
import fr from '@/messages/fr-CA/filters.json'
import MobileFilterDrawer from './MobileFilterDrawer'

expect.extend(toHaveNoViolations)

function Filters({ title }: { title: string }) {
	const [open, setOpen] = useState(false)
	return (
		<>
			<button onClick={() => setOpen(true)}>{title}</button>
			<MobileFilterDrawer open={open} onClose={() => setOpen(false)}>
				<input aria-label='Search' />
			</MobileFilterDrawer>
		</>
	)
}

describe.each([en, fr])('$filters.title drawer', (messages) => {
	it('supports keyboard and close-button dismissal with focus return and no a11y violations', async () => {
		const user = userEvent.setup()
		const { title, close } = messages.filters
		render(<Filters title={title} />, { messages })
		const trigger = screen.getByRole('button', { name: title })
		await user.tab()
		expect(trigger).toHaveFocus()
		await user.keyboard('{Enter}')
		const dialog = await screen.findByRole('dialog', { name: title })
		const closeButton = within(dialog).getByRole('button', { name: close })
		await waitFor(() => expect(closeButton).toHaveFocus())
		expect(await axe(dialog)).toHaveNoViolations()
		await user.tab()
		expect(within(dialog).getByRole('textbox')).toHaveFocus()
		await user.keyboard('{Escape}')
		await waitFor(() => expect(dialog).not.toBeInTheDocument())
		await waitFor(() => expect(trigger).toHaveFocus())
		await user.click(trigger)
		await user.click(await screen.findByRole('button', { name: close }))
		await waitFor(() =>
			expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
		)
		await waitFor(() => expect(trigger).toHaveFocus())
	})
})
