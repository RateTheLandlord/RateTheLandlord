'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { socialLinks } from '@/components/layout/Links'
import Github from '@/components/svg/social/Github'
import { useCookieSettings } from '@/components/postHog/PHProvider'
import { useAdsenseConsent } from '@/components/adsense/AdsenseConsent'
import ButtonLight from '@/components/ui/ButtonLight'

export default function AppRouterFooter() {
	const t = useTranslations('layout.footer')
	const cookieSettings = useCookieSettings()
	const { openAdvertisingSettings } = useAdsenseConsent()
	const year = new Date().getFullYear()

	return (
		<footer className='font-inclusive bg-white' data-testid='footer-1'>
			<div className='mx-auto max-w-7xl px-4 py-12 sm:px-6 md:flex md:items-center md:justify-between lg:px-8'>
				<div className='flex flex-wrap items-center justify-center gap-x-6 gap-y-3 md:order-2'>
					<Link href='/terms-and-conditions'>{t('terms')}</Link>
					<Link href='/privacy-policy'>{t('privacy')}</Link>
					{cookieSettings && (
						<ButtonLight
							type='button'
							variant='text'
							onClick={cookieSettings.show}
						>
							{t('cookies')}
						</ButtonLight>
					)}
					{openAdvertisingSettings && (
						<ButtonLight
							type='button'
							variant='text'
							onClick={openAdvertisingSettings}
						>
							{t('advertising-settings')}
						</ButtonLight>
					)}
					<div className='flex flex-wrap gap-2'>
						{socialLinks.map((item) => (
							<a
								key={item.name}
								href={item.href}
								className='flex items-center text-gray-400 hover:text-gray-500'
							>
								<span className='sr-only'>{item.name}</span>
								{item.icon}
							</a>
						))}
						<a
							href='https://github.com/RateTheLandlord'
							className='text-gray-400 hover:text-gray-500'
						>
							<span className='sr-only'>Github</span>
							<Github />
						</a>
					</div>
				</div>
				<div className='mt-8 md:order-1 md:mt-0'>
					<p className='text-center text-base text-gray-400'>
						&copy; {year} {t('copy')}
					</p>
				</div>
			</div>
		</footer>
	)
}
