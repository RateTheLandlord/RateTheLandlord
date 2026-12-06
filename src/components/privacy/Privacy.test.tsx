/**
 * @jest-environment jsdom
 */
import React from 'react'
import { render, screen } from '@/test-utils'
import englishAbout from '@/messages/en-CA/about.json'
import frenchAbout from '@/messages/fr-CA/about.json'
import Privacy from './Privacy'
import { axe, toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)

describe('Privacy Component', () => {
	it.each([
		['en-CA', 'Privacy Policy', englishAbout.about.moderation['ai-disclosure']],
		[
			'fr-CA',
			'Politique de confidentialité',
			frenchAbout.about.moderation['ai-disclosure'],
		],
	] as const)(
		'renders the shared disclosure in %s with no a11y violations',
		async (locale, title, disclosure) => {
			const { container } = render(<Privacy locale={locale} />)
			expect(
				screen.getByRole('heading', { level: 1, name: title }),
			).toBeVisible()
			expect(screen.getByText(disclosure)).toBeVisible()
			expect(await axe(container)).toHaveNoViolations()
		},
	)
})
