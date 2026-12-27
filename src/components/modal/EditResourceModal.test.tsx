/** @jest-environment jsdom */
import { render, screen, waitFor } from '@/test-utils'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { Country } from '@/types/ReviewTypes'
import EditResourceModal from './EditResourceModal'

const resource = {
	id: 7,
	name: 'Tenant support',
	country_code: Country.US,
	city: 'Portland',
	state: 'OREGON',
	address: 'Example Ave',
	phone_number: '123',
	description: 'Saved description',
	href: 'https://example.org',
	date_added: null,
}
const originalFetch = globalThis.fetch
afterEach(() => {
	globalThis.fetch = originalFetch
})

it('shows saved resource fields with no a11y violations and lets the user cancel', async () => {
	const onClose = jest.fn()
	const user = userEvent.setup()
	render(<EditResourceModal selectedResource={resource} onClose={onClose} />)
	expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
		resource.description,
	)
	expect(screen.getByTestId('StateSelector-component')).toHaveValue(
		resource.state,
	)
	expect(await axe(document.body)).toHaveNoViolations()
	await user.click(screen.getByRole('button', { name: 'Cancel' }))
	expect(onClose).toHaveBeenCalledTimes(1)
})

it('keeps cleared fields empty and prevents duplicate saves while submitting', async () => {
	const user = userEvent.setup()
	const request = Promise.withResolvers<Response>()
	const fetcher = jest.fn().mockReturnValue(request.promise)
	globalThis.fetch = fetcher
	const onClose = jest.fn()
	render(<EditResourceModal selectedResource={resource} onClose={onClose} />)
	for (const name of ['Description', 'Address']) {
		const input = screen.getByRole('textbox', { name })
		await user.clear(input)
		expect(input).toHaveValue('')
	}
	const submit = screen.getByRole('button', { name: 'Submit' })
	await user.click(submit)
	expect(submit).toBeDisabled()
	expect(submit).toHaveAttribute('aria-busy', 'true')
	expect(screen.getByRole('status')).toBeVisible()
	await user.click(submit)
	expect(fetcher).toHaveBeenCalledTimes(1)
	expect(fetcher).toHaveBeenCalledWith(
		'/api/tenant-resources/edit-resource',
		expect.objectContaining({
			method: 'POST',
			body: JSON.stringify({ ...resource, address: '', description: '' }),
		}),
	)
	expect(onClose).not.toHaveBeenCalled()
	request.resolve({ ok: true } as Response)
	await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
	await waitFor(() => expect(submit).toBeEnabled())
})
