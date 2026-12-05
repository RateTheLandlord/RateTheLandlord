/**
 * @jest-environment jsdom
 */
import { render } from '@testing-library/react'
import { axe } from 'jest-axe'

afterEach(() => {
	jest.restoreAllMocks()
})

it('renders and initializes the production homepage ad without a11y violations', async () => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_ENVIRONMENT: 'production',
	})
	const { default: Adsense, AD_UNITS } = await import('./Adsense')

	const { container } = render(<Adsense slot={AD_UNITS.HOMEPAGE} />)

	expect(container.querySelector('ins.adsbygoogle')).toHaveAttribute(
		'data-ad-slot',
		AD_UNITS.HOMEPAGE,
	)
	expect(window).toHaveProperty('adsbygoogle', [{}])
	expect(await axe(container)).toHaveNoViolations()
})
