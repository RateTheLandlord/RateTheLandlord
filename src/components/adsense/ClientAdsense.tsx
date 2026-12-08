'use client'

import { Adsense } from '@ctrl/react-adsense'
import type { ComponentProps } from 'react'
import { useAdsenseConsent } from './AdsenseConsent'

export default function ClientAdsense(props: ComponentProps<typeof Adsense>) {
	const { canRequestAds } = useAdsenseConsent()
	return canRequestAds ? <Adsense {...props} /> : null
}
