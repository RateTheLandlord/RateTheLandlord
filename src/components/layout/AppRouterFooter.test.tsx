/** @jest-environment jsdom */
import englishLayout from '@/messages/en-CA/layout.json'
import frenchLayout from '@/messages/fr-CA/layout.json'
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { NextIntlClientProvider } from 'next-intl'
import AppRouterFooter from './AppRouterFooter'

it.each([
	['en-CA', englishLayout, '', 'Privacy Policy', 'Terms and Conditions'],
	[
		'fr-CA',
		frenchLayout,
		'/fr-CA',
		'Politique de confidentialité',
		'Conditions d’utilisation',
	],
] as const)(
	'links to the localized documents in %s with no a11y violations',
	async (locale, messages, prefix, privacy, terms) => {
		const { container } = render(
			<NextIntlClientProvider locale={locale} messages={messages}>
				<AppRouterFooter />
			</NextIntlClientProvider>,
		)

		expect(screen.getByRole('link', { name: privacy })).toHaveAttribute(
			'href',
			`${prefix}/privacy-policy`,
		)
		expect(screen.getByRole('link', { name: terms })).toHaveAttribute(
			'href',
			`${prefix}/terms-and-conditions`,
		)
		expect(await axe(container)).toHaveNoViolations()
	},
)
