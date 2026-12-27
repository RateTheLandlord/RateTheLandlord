import { Resource } from '@/util/interfaces/Interfaces'
import { countryName } from '@/util/helpers/getCountryCodes'
import Spinner from '../ui/Spinner'
import { useTranslations } from 'next-intl'

interface IProps {
	data: Resource[]
	isLoading: boolean
}

function InfiniteScroll({ data, isLoading }: IProps) {
	const t = useTranslations('resources')

	return (
		<div className='w-full px-4'>
			<ul
				role='list'
				className='mt-4 grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-3 xl:gap-x-8'
			>
				{data.map((resource) => (
					<li
						key={resource.id}
						className='overflow-hidden rounded-xl border border-gray-200 hover:border-teal-500'
					>
						<a href={resource.href}>
							<div className='flex flex-col items-center gap-x-4 border-b border-gray-900/5 bg-gray-50 p-6'>
								<h4 className='text-center text-xl leading-6 text-gray-900'>
									{resource.name}
								</h4>
								<h5 className='text-xs leading-6 text-gray-900'>
									{`${resource.city.length > 0 ? `${resource.city}, ` : ''}${
										resource.state === 'NO STATE / PROVINCE'
											? `${countryName(resource.country_code)}`
											: `${resource.state},
										${resource.country_code} `
									}`}
								</h5>
							</div>
							<dl className='-my-3 divide-y divide-gray-100 px-6 py-4 text-sm leading-6'>
								{resource.address && (
									<div className='flex justify-between gap-x-4 py-3'>
										<dt className='text-gray-500'>{t('address')}</dt>
										<dd className='text-gray-700'>{resource.address}</dd>
									</div>
								)}
								{resource.phone_number && (
									<div className='flex justify-between gap-x-4 py-3'>
										<dt className='text-gray-500'>{t('phone')}</dt>
										<dd className='text-gray-700'>{resource.phone_number}</dd>
									</div>
								)}
								<div className='flex justify-between gap-x-4 py-3'>
									<dd className='flex items-start gap-x-2'>
										<div className='text-gray-700'>{resource.description}</div>
									</dd>
								</div>
							</dl>
						</a>
					</li>
				))}
			</ul>
			{isLoading && (
				<div className='flex w-full justify-center py-5'>
					<Spinner />
				</div>
			)}
		</div>
	)
}

export default InfiniteScroll
