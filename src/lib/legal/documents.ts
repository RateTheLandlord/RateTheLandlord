import type { SiteLocale } from '@/lib/seo/metadata'
import englishAbout from '@/messages/en-CA/about.json'
import englishLegal from '@/messages/en-CA/legal.json'
import frenchAbout from '@/messages/fr-CA/about.json'
import frenchLegal from '@/messages/fr-CA/legal.json'

type LegalSection = {
	heading: string
	subheading?: string
	paragraphs: string[]
}

export type LegalDocumentContent = {
	title: string
	description: string
	introduction: string
	sections: Record<string, LegalSection>
}

const documents = {
	'en-CA': {
		...englishLegal,
		moderationDisclosure: englishAbout.about.moderation['ai-disclosure'],
	},
	'fr-CA': {
		...frenchLegal,
		moderationDisclosure: frenchAbout.about.moderation['ai-disclosure'],
	},
}

export function getLegalDocument(
	locale: SiteLocale,
	document: 'privacy' | 'terms',
): LegalDocumentContent {
	const { privacy, terms, moderationDisclosure } = documents[locale]
	if (document === 'terms') return terms

	return {
		...privacy,
		sections: {
			...privacy.sections,
			sharing: {
				...privacy.sections.sharing,
				paragraphs: [moderationDisclosure],
			},
		},
	}
}
