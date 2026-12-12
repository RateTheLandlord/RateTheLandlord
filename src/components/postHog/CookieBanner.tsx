'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useCookieSettings } from './PHProvider'

export default function CookieBanner({ privacyHref }: { privacyHref: string }) {
	const t = useTranslations('cookie')
	const settings = useCookieSettings()
	if (!settings?.open) return null

	return (
		<div className='font-inclusive pointer-events-none fixed inset-x-0 bottom-0 z-40 px-6 pb-6'>
			<section
				aria-label={t('title')}
				className='pointer-events-auto ml-auto max-w-xl rounded-xl bg-white p-6 shadow-lg ring-1 ring-gray-900/10'
			>
				<h2 className='text-base font-semibold text-gray-900'>{t('title')}</h2>
				<p className='mt-2 text-sm leading-6 text-gray-900'>
					{t('body')}{' '}
					<Link href={privacyHref} className='font-semibold text-indigo-600'>
						{t('privacy')}
					</Link>
				</p>
				<div className='mt-4 flex flex-wrap items-center gap-3'>
					<button
						type='button'
						className='cursor-pointer rounded-md border border-gray-700 px-3 py-2 text-sm font-medium text-gray-900'
						onClick={() => settings.choose('granted')}
					>
						{t('accept')}
					</button>
					<button
						type='button'
						className='cursor-pointer rounded-md border border-gray-700 px-3 py-2 text-sm font-medium text-gray-900'
						onClick={() => settings.choose('denied')}
					>
						{t('decline')}
					</button>
					<button
						type='button'
						className='cursor-pointer px-3 py-2 text-sm text-gray-700 underline'
						onClick={settings.close}
					>
						{t('close')}
					</button>
				</div>
			</section>
		</div>
	)
}
