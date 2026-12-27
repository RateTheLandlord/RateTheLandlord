import {
	Dialog,
	DialogBackdrop,
	DialogPanel,
	DialogTitle,
	PopoverGroup,
} from '@headlessui/react'
import CloseButton from './CloseButton'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

interface MobileFilterDrawerProps {
	open: boolean
	onClose: () => void
	children: ReactNode
}

export default function MobileFilterDrawer({
	open,
	onClose,
	children,
}: MobileFilterDrawerProps) {
	const t = useTranslations('filters')
	return (
		<Dialog
			open={open}
			onClose={onClose}
			className='fixed inset-0 z-40 lg:hidden'
		>
			<DialogBackdrop
				transition
				className='fixed inset-0 bg-black/25 transition-opacity duration-300 ease-linear data-closed:opacity-0 motion-reduce:transition-none'
			/>
			<div className='flex h-full' data-testid='mobile-review-filters-1'>
				<DialogPanel
					transition
					className='relative ml-auto flex h-full w-full max-w-xs flex-col overflow-y-auto bg-white pt-4 pb-12 shadow-xl transition-transform duration-300 ease-in-out data-closed:translate-x-full motion-reduce:transition-none'
				>
					<div className='flex items-center justify-between px-4'>
						<DialogTitle className='text-lg text-gray-900'>
							{t('title')}
						</DialogTitle>
						<CloseButton label={t('close')} onClick={onClose} />
					</div>
					<PopoverGroup className='mx-2 mt-4 flex flex-col items-center gap-2 divide-y'>
						{children}
					</PopoverGroup>
				</DialogPanel>
			</div>
		</Dialog>
	)
}
