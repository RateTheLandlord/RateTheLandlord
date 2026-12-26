/**
 * @jest-environment jsdom
 */
import { render } from '@testing-library/react'
import { axe } from 'jest-axe'

afterEach(() => {
	Reflect.deleteProperty(window, 'adsbygoogle')
	jest.restoreAllMocks()
})

it('queues production display and in-feed ads without a provider or a11y violations', async () => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_ENVIRONMENT: 'production',
	})
	const { default: Adsense, AD_UNITS } = await import('./Adsense')

	const { container } = render(
		<>
			<Adsense slot={AD_UNITS.HOMEPAGE} />
			<Adsense slot={AD_UNITS.REVIEW_FEED} type='in-feed' />
		</>,
	)

	const slots = container.querySelectorAll('ins.adsbygoogle')
	expect(slots).toHaveLength(2)
	expect(slots[0]).toHaveAttribute('data-ad-slot', AD_UNITS.HOMEPAGE)
	expect(slots[1]).toHaveAttribute('data-ad-slot', AD_UNITS.REVIEW_FEED)
	expect(slots[1]).toHaveAttribute('data-ad-format', 'fluid')
	expect(window).toHaveProperty('adsbygoogle', [{}, {}])
	expect(await axe(container)).toHaveNoViolations()
})

it('keeps development slots as placeholders', async () => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_ENVIRONMENT: 'development',
	})
	await jest.isolateModulesAsync(async () => {
		const { default: Adsense, AD_UNITS } = await import('./Adsense')
		const { container } = render(<Adsense slot={AD_UNITS.HOMEPAGE} />)
		expect(container).toHaveTextContent('AD')
		expect(container.querySelector('ins.adsbygoogle')).toBeNull()
		expect(window).not.toHaveProperty('adsbygoogle')
	})
})
