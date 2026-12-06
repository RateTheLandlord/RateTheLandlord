/** @jest-environment jsdom */
import PrivacyPolicyPage, {
	generateMetadata as privacyMetadata,
} from '@/app/[locale]/privacy-policy/page'
import TermsPage, {
	generateMetadata as termsMetadata,
} from '@/app/[locale]/terms-and-conditions/page'
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'

it.each([
	[
		PrivacyPolicyPage,
		privacyMetadata,
		'en-CA',
		'/privacy-policy',
		'Privacy Policy',
		'7. Bot Detection Services',
		'12. Contact Information',
		12,
	],
	[
		PrivacyPolicyPage,
		privacyMetadata,
		'fr-CA',
		'/fr-CA/privacy-policy',
		'Politique de confidentialité',
		'7. Services de détection des robots',
		'12. Coordonnées',
		12,
	],
	[
		TermsPage,
		termsMetadata,
		'en-CA',
		'/terms-and-conditions',
		'Terms and Conditions',
		'6. Governing Law',
		'8. Contact Information',
		8,
	],
	[
		TermsPage,
		termsMetadata,
		'fr-CA',
		'/fr-CA/terms-and-conditions',
		'Conditions d’utilisation',
		'6. Droit applicable',
		'8. Coordonnées',
		8,
	],
] as const)(
	'renders all sections and localized metadata for %s in %s without a11y violations',
	async (
		Page,
		generateMetadata,
		locale,
		path,
		title,
		section,
		contact,
		sectionCount,
	) => {
		const props = { params: Promise.resolve({ locale }) }
		const { container } = render(await Page(props))

		expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible()
		expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(
			sectionCount,
		)
		expect(
			screen.getByRole('heading', { level: 2, name: section }),
		).toBeVisible()
		expect(
			screen.getByRole('heading', { level: 2, name: contact }),
		).toBeVisible()
		expect(screen.getByText(/contact@ratethelandlord\.org/)).toBeVisible()
		expect(await axe(container)).toHaveNoViolations()

		const metadata = await generateMetadata(props)
		expect(metadata.title).toEqual({ absolute: `${title} | Rate The Landlord` })
		expect(metadata.alternates?.canonical).toBe(
			`https://ratethelandlord.org${path}`,
		)
	},
)
