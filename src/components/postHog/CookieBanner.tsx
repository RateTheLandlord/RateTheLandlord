'use client'

import { useState } from 'react'
import { useAdsenseConsent } from '@/components/adsense/AdsenseConsent'
import type { RegionalChoices } from '@/components/adsense/consent'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import ButtonLight from '@/components/ui/ButtonLight'
import { useCookieSettings } from './PHProvider'

export default function CookieBanner({ privacyHref }: { privacyHref: string }) {
	const t = useTranslations('cookie')
	const settings = useCookieSettings()
	const { regionalChoices } = useAdsenseConsent()
	if (!settings?.open && !regionalChoices) return null
	const title = t(regionalChoices ? 'regionalTitle' : 'title')
	const body = t(regionalChoices ? 'regionalBody' : 'body')

	return (
		<div className='font-inclusive pointer-events-none fixed inset-x-0 bottom-0 z-40 px-6 pb-6'>
			<section
				aria-label={title}
				className='pointer-events-auto ml-auto max-h-[80dvh] max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-lg ring-1 ring-gray-900/10'
			>
				<h2 className='text-base font-semibold text-gray-900'>{title}</h2>
				<p className='mt-2 text-sm leading-6 text-gray-900'>
					{body}{' '}
					<Link href={privacyHref} className='font-semibold text-indigo-600'>
						{t('privacy')}
					</Link>
				</p>
				{regionalChoices ? (
					<RegionalControls
						key={JSON.stringify(regionalChoices.saved)}
						settings={regionalChoices}
					/>
				) : (
					settings && (
						<div className='mt-4 flex flex-wrap items-center gap-3'>
							<ButtonLight
								type='button'
								onClick={() => settings.choose('granted')}
							>
								{t('accept')}
							</ButtonLight>
							<ButtonLight
								type='button'
								onClick={() => settings.choose('denied')}
							>
								{t('decline')}
							</ButtonLight>
							<ButtonLight
								type='button'
								variant='text'
								className='px-3 py-2 text-sm text-gray-700 underline'
								onClick={settings.close}
							>
								{t('close')}
							</ButtonLight>
						</div>
					)
				)}
			</section>
		</div>
	)
}

function RegionalControls({ settings }: { settings: RegionalChoices }) {
	const t = useTranslations('cookie')
	const [choices, setChoices] = useState(
		settings.saved ?? { advertising: false, analytics: false },
	)
	return (
		<>
			<div className='mt-4 grid gap-2 text-sm text-gray-900'>
				{(['advertising', 'analytics'] as const).map((name) => (
					<label key={name} className='flex cursor-pointer items-center gap-2'>
						<input
							type='checkbox'
							className='size-4 cursor-pointer accent-teal-700'
							checked={choices[name]}
							onChange={(event) =>
								setChoices({ ...choices, [name]: event.target.checked })
							}
						/>
						{t(name)}
					</label>
				))}
			</div>
			<div className='mt-4 flex flex-wrap items-center gap-3'>
				<ButtonLight
					type='button'
					onClick={() =>
						settings.choose({ advertising: true, analytics: true })
					}
				>
					{t('allowAll')}
				</ButtonLight>
				<ButtonLight
					type='button'
					onClick={() =>
						settings.choose({ advertising: false, analytics: false })
					}
				>
					{t('declineAll')}
				</ButtonLight>
				<ButtonLight type='button' onClick={() => settings.choose(choices)}>
					{t('save')}
				</ButtonLight>
				<ButtonLight
					type='button'
					variant='text'
					className='px-3 py-2 text-sm text-gray-700 underline'
					onClick={settings.close}
				>
					{t('close')}
				</ButtonLight>
			</div>
		</>
	)
}
