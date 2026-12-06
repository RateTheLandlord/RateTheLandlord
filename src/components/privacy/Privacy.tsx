import LegalDocument from '@/components/legal/LegalDocument'
import { getLegalDocument } from '@/lib/legal/documents'
import type { SiteLocale } from '@/lib/seo/metadata'

export default function Privacy({ locale }: { locale: SiteLocale }) {
	return <LegalDocument content={getLegalDocument(locale, 'privacy')} />
}
