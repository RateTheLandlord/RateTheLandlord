/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@/test-utils'
import { axe } from 'jest-axe'
import CookieBanner from './CookieBanner'
import { useCookieSettings } from './PHProvider'

jest.mock('./PHProvider', () => ({ useCookieSettings: jest.fn() }))

const settings = {
	open: true,
	show: jest.fn(),
	close: jest.fn(),
	choose: jest.fn(),
}

beforeEach(() => {
	jest.mocked(useCookieSettings).mockReturnValue(settings)
})

it('shows separate choices and the localized privacy link with no a11y violations', async () => {
	const { container } = render(
		<CookieBanner privacyHref='/fr-CA/privacy-policy' />,
	)

	expect(screen.getByRole('link', { name: 'cookie.privacy' })).toHaveAttribute(
		'href',
		'/fr-CA/privacy-policy',
	)
	const accept = screen.getByRole('button', { name: 'cookie.accept' })
	const decline = screen.getByRole('button', { name: 'cookie.decline' })
	const close = screen.getByRole('button', { name: 'cookie.close' })
	for (const button of [accept, decline, close]) {
		expect(button).toHaveAttribute('type', 'button')
		fireEvent.click(button)
	}
	expect(settings.choose).toHaveBeenNthCalledWith(1, 'granted')
	expect(settings.choose).toHaveBeenNthCalledWith(2, 'denied')
	expect(settings.close).toHaveBeenCalledTimes(1)
	expect(await axe(container)).toHaveNoViolations()
})

it('hides closed settings', () => {
	jest.mocked(useCookieSettings).mockReturnValue({ ...settings, open: false })
	render(<CookieBanner privacyHref='/privacy-policy' />)
	expect(screen.queryByRole('region')).not.toBeInTheDocument()
})
