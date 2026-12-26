'use client'

import Script from 'next/script'
import { useEffect, useState, type ReactNode } from 'react'
import {
	ADSENSE_SCRIPT,
	AdsenseConsentContext,
	type ConsentState,
} from './consent'
import { watchGoogleConsent } from './googleConsent'

export default function GoogleMessaging({ children }: { children: ReactNode }) {
	const [consent, setConsent] = useState<ConsentState>()
	const [scriptReady, setScriptReady] = useState(false)

	useEffect(() => watchGoogleConsent(setConsent), [])

	return (
		<AdsenseConsentContext.Provider
			value={{
				managedConsent: true,
				analyticsChoice: 'pending',
				...consent,
				canRequestAds: scriptReady && consent?.canRequestAds === true,
			}}
		>
			{/* AdSense loads the CMP. Register callbacks and pause ads first. */}
			{consent && (
				<Script
					src={ADSENSE_SCRIPT}
					crossOrigin='anonymous'
					onReady={() => setScriptReady(true)}
				/>
			)}
			{children}
		</AdsenseConsentContext.Provider>
	)
}
