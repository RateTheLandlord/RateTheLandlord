'use client'

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'

export function ReviewModerationNotice() {
	const t = useTranslations('about.moderation')
	return (
		<p className='text-sm text-gray-700'>
			{t('ai-screening')} {t('anonymity-reminder')}{' '}
			<Link
				href='/privacy-policy'
				target='_blank'
				rel='noopener'
				className='underline'
			>
				{t('privacy-policy-link')}
			</Link>
		</p>
	)
}

export function ReviewModerationDisclosure() {
	const t = useTranslations('about.moderation')
	return <p>{t('ai-disclosure')}</p>
}
