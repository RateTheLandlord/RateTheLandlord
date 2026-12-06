import type { Metadata } from 'next'
import Terms from '@/components/terms/Terms'
import { getLegalDocument } from '@/lib/legal/documents'
import { createPageMetadata, type SiteLocale } from '@/lib/seo/metadata'

type PageProps = { params: Promise<{ locale: SiteLocale }> }

export async function generateMetadata({
	params,
}: PageProps): Promise<Metadata> {
	const { locale } = await params
	const { title, description } = getLegalDocument(locale, 'terms')
	return createPageMetadata({
		locale,
		path: '/terms-and-conditions',
		title: `${title} | Rate The Landlord`,
		description,
	})
}

export default async function TermsAndConditionsPage({ params }: PageProps) {
	const { locale } = await params
	return (
		<main className='flex w-full justify-center'>
			<div className='container mt-5 flex flex-col items-center gap-4 px-2'>
				<Terms locale={locale} />
			</div>
		</main>
	)
}
