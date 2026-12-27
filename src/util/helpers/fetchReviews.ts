import type { QueryParams } from '@/components/reviews/Review'
import type { Resource, UserReview } from '../interfaces/Interfaces'
import type { ResourceQuery } from '@/lib/tenantResource/Types'

async function fetchPage<T>(
	url: string,
	field: 'reviews' | 'resources',
	queryParams: QueryParams | ResourceQuery,
) {
	const response = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ queryParams }),
	})
	if (!response.ok) throw new Error('Unable to load results')

	const data = (await response.json()) as Record<string, unknown>
	const items = data[field]
	const total =
		typeof data.total === 'string' && /^\d+$/.test(data.total)
			? Number(data.total)
			: data.total
	if (
		!Array.isArray(items) ||
		typeof total !== 'number' ||
		!Number.isSafeInteger(total) ||
		total < 0
	) {
		throw new Error('Invalid results')
	}
	return { items: items as T[], total }
}

export function fetchReviews(queryParams: QueryParams) {
	return fetchPage<UserReview>(
		'/api/review/get-reviews',
		'reviews',
		queryParams,
	)
}

export function fetchResources(queryParams: ResourceQuery) {
	return fetchPage<Resource>(
		'/api/tenant-resources/get-resources',
		'resources',
		queryParams,
	)
}
