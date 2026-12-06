import { useModal } from '@/components/modal/ModalContext'
import Spinner from '@/components/ui/Spinner'
import type { FlaggedReview, ReviewReport } from '@/lib/review/flagged'
import { FetchResponseError } from '@/util/helpers/fetcher'
import type { Review } from '@/util/interfaces/Interfaces'
import dayjs from 'dayjs'
import { toast } from 'react-toastify'
import useSWR from 'swr'

function ReviewReportHistory({
	flagReason,
	reports,
}: {
	flagReason: string | null
	reports: ReviewReport[]
}) {
	const history = reports.filter(
		(report) => report.reported_at !== null || report.reason !== flagReason,
	)

	return (
		<>
			{flagReason && <p>{flagReason}</p>}
			{history.length > 0 && (
				<details className='mt-2'>
					<summary className='cursor-pointer font-medium text-indigo-700'>
						Report history ({history.length})
					</summary>
					<ul className='mt-2 space-y-2'>
						{history.map(({ id, reason, reported_at }) => (
							<li key={id}>
								<p className='text-xs text-gray-600'>
									{reported_at === null ? (
										'Earlier flag reason'
									) : (
										<time dateTime={reported_at}>
											{dayjs(reported_at).format('YYYY-MM-DD HH:mm:ss')}
										</time>
									)}
								</p>
								<p>{reason}</p>
							</li>
						))}
					</ul>
				</details>
			)}
		</>
	)
}

const FlaggedReviews = () => {
	const { openModal } = useModal()

	const {
		data: reviews,
		error,
		mutate,
	} = useSWR<FlaggedReview[], unknown>(
		'/api/admin/get-flagged',
		async (url: string) => {
			const response = await fetch(url)
			if (!response.ok) throw new FetchResponseError(response.status)
			return (await response.json()) as FlaggedReview[]
		},
	)

	if (error) return <div>failed to load</div>
	if (!reviews) return <Spinner />

	const onSubmitApproveReview = (review: Review) => {
		const editedReview = {
			...review,
			admin_approved: true,
			flagged: false,
		}
		fetch('/api/review/edit-review', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(editedReview),
		})
			.then((result) => {
				if (!result.ok) {
					throw new Error()
				}
			})
			.then(() => {
				mutate().catch(() => console.error('Failed to Mutate Flagged Reviews'))
				toast.success('Success!')
			})
			.catch((err) => {
				console.log(err)
				toast.error('Failure: Something went wrong, please try again.')
			})
	}

	return (
		<div
			data-testid='flagged-reviews'
			className='container flex w-full flex-wrap justify-center'
		>
			<div className='ring-opacity-5 container -mx-4 overflow-x-auto shadow ring-1 ring-black sm:-mx-6 md:mx-0 md:rounded-lg'>
				<table className='min-w-full divide-y divide-gray-300'>
					<thead className='bg-gray-50'>
						<tr>
							<th
								scope='col'
								className='py-3.5 pr-3 pl-4 text-left text-sm text-gray-900 sm:pl-6'
							>
								Landlord
							</th>
							<th
								scope='col'
								className='px-3 py-3.5 text-left text-sm text-gray-900'
							>
								Moderation history
							</th>
							<th
								scope='col'
								className='hidden px-3 py-3.5 text-left text-sm text-gray-900 lg:table-cell'
							>
								Date of Review
							</th>
							<th
								scope='col'
								className='hidden px-3 py-3.5 text-left text-sm text-gray-900 sm:table-cell'
							>
								Review
							</th>
							<th scope='col' className='relative py-3.5 pr-4 pl-3 sm:pr-6'>
								<span className='sr-only'>Approve</span>
							</th>
							<th scope='col' className='relative py-3.5 pr-4 pl-3 sm:pr-6'>
								<span className='sr-only'>Edit</span>
							</th>
							<th scope='col' className='relative py-3.5 pr-4 pl-3 sm:pr-6'>
								<span className='sr-only'>Suspicious</span>
							</th>
							<th scope='col' className='relative py-3.5 pr-4 pl-3 sm:pr-6'>
								<span className='sr-only'>Remove</span>
							</th>
						</tr>
					</thead>
					<tbody className='divide-y divide-gray-200 bg-white'>
						{reviews.map(({ report_history = [], ...review }) => (
							<tr
								key={review.id}
								className={`${review.admin_approved ? 'bg-green-100' : ''}`}
							>
								<td className='w-full max-w-0 py-4 pr-3 pl-4 text-sm text-gray-900 sm:w-auto sm:max-w-none sm:pl-6'>
									{review.landlord}
									<dl className='sm:hidden'>
										<dt className='sr-only'>Review</dt>
										<dd className='mt-1 truncate text-gray-700'>
											{review.review}
										</dd>
									</dl>
								</td>
								<td className='max-w-xs min-w-40 px-3 py-4 text-sm wrap-anywhere text-gray-700'>
									<ReviewReportHistory
										flagReason={review.flagged_reason}
										reports={report_history}
									/>
								</td>
								<td className='hidden max-w-xs px-3 py-4 text-sm text-gray-500 lg:table-cell'>
									{dayjs(review.date_added).format('YYYY-MM-DD HH:mm:ss')}
								</td>
								<td className='hidden px-3 py-4 text-sm text-gray-500 sm:table-cell'>
									{review.review}
								</td>
								<td className='py-4 pr-4 pl-3 text-center text-sm sm:pr-6'>
									<button
										onClick={() => {
											onSubmitApproveReview(review)
										}}
										className='cursor-pointer text-indigo-600 hover:text-indigo-900'
									>
										Approve
									</button>
								</td>
								<td className='py-4 pr-4 pl-3 text-center text-sm sm:pr-6'>
									<button
										onClick={() => {
											openModal('adminEditReview', { selectedReview: review })
										}}
										className='cursor-pointer text-indigo-600 hover:text-indigo-900'
									>
										Edit
									</button>
								</td>
								<td className='py-4 pr-4 pl-3 text-center text-sm sm:pr-6'>
									<button
										onClick={() => {
											openModal('suspiciousReview', { selectedReview: review })
										}}
										className='cursor-pointer text-indigo-600 hover:text-indigo-900'
									>
										Suspicious
									</button>
								</td>

								<td className='py-4 pr-4 pl-3 text-center text-sm sm:pr-6'>
									<button
										onClick={() => {
											openModal('adminRemoveReview', {
												selectedReview: review,
											})
										}}
										className='cursor-pointer text-indigo-600 hover:text-indigo-900'
									>
										Remove
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	)
}

export default FlaggedReviews
