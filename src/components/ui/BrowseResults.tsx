import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import ButtonLight from './ButtonLight'
import Spinner from './Spinner'

interface Props {
	empty: boolean
	isLoading: boolean
	failed: boolean
	retry: () => void
	children: ReactNode
}

export default function BrowseResults({
	empty,
	isLoading,
	failed,
	retry,
	children,
}: Props) {
	const t = useTranslations('filters')
	return (
		<div className='min-w-0 flex-1'>
			{!empty && children}
			{empty && isLoading && (
				<div className='flex justify-center py-5'>
					<Spinner />
				</div>
			)}
			{failed && (
				<div role='alert' className='flex flex-col items-center gap-3 p-6'>
					<p>{t('load-error')}</p>
					<ButtonLight type='button' onClick={retry}>
						{t('retry')}
					</ButtonLight>
				</div>
			)}
			{empty && !isLoading && !failed && (
				<div className='mx-auto flex w-full max-w-7xl flex-auto flex-col justify-center p-6'>
					<h1 className='mt-4 text-3xl text-gray-900 sm:text-5xl'>
						{t('no-results')}
					</h1>
					<p className='mt-6 text-base leading-7 text-gray-600'>
						{t('no-body')}
					</p>
				</div>
			)}
		</div>
	)
}
