/** @jest-environment jsdom */
import { fireEvent, render, screen } from '@/test-utils'
import { axe } from 'jest-axe'
import BrowseResults from './BrowseResults'

it('keeps existing results visible during a retry and passes a11y checks', async () => {
	const retry = jest.fn()
	const { container } = render(
		<BrowseResults empty={false} failed isLoading={false} retry={retry}>
			Existing result
		</BrowseResults>,
	)
	expect(screen.getByText('Existing result')).toBeVisible()
	expect(screen.getByRole('alert')).toHaveTextContent('filters.load-error')
	fireEvent.click(screen.getByRole('button', { name: 'filters.retry' }))
	expect(retry).toHaveBeenCalledTimes(1)
	expect(await axe(container)).toHaveNoViolations()
})
