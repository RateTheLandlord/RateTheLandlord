'use client'

import { Adsense } from '@ctrl/react-adsense'
import { useId, useLayoutEffect, useRef, type ComponentProps } from 'react'
import { useAdsenseConsent } from './AdsenseConsent'

const sizes: [number, number][] = [
	[728, 90],
	[468, 60],
	[320, 100],
	[300, 50],
]

function LimitedAd({ path }: { path: string }) {
	const id = useId()
	const container = useRef<HTMLDivElement>(null)

	// Destroy the GPT slot before React removes its element from the page.
	useLayoutEffect(() => {
		const width = container.current?.clientWidth ?? 0
		// Match the existing display breakpoints and narrower in-feed columns.
		const size = sizes.find(([minWidth]) => width >= minWidth)
		if (!size) return
		const slot = googletag.defineSlot(path, size, id)
		if (!slot) return
		slot.addService(googletag.pubads())
		googletag.display(id)
		return () => {
			googletag.destroySlots([slot])
		}
	}, [id, path])

	return <div ref={container} id={id} className='w-full text-center' />
}

export default function ClientAdsense(props: ComponentProps<typeof Adsense>) {
	const { canRequestAdsense, limitedAdUnitPath } = useAdsenseConsent()
	if (limitedAdUnitPath) return <LimitedAd path={limitedAdUnitPath} />
	return canRequestAdsense ? <Adsense {...props} /> : null
}
