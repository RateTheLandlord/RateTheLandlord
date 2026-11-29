import { QueryParams, ReviewsResponse } from '@/components/reviews/Review'
import { ResourceResponse } from '../interfaces/Interfaces'
import { ResourceQuery } from '@/lib/tenantResource/Types'

export async function fetchReviews(queryParams?: QueryParams) {
	const url = `/api/review/get-reviews`

	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({ queryParams }),
		})

		if (!response.ok) {
			throw new Error('Network response was not ok')
		}

		const data: ReviewsResponse = (await response.json()) as ReviewsResponse
		return data
	} catch {
		console.error('Error fetching reviews')
		return {
			reviews: [],
			total: 0,
			requestFailed: true,
		}
	}
}

export async function fetchResources(
	queryParams?: ResourceQuery,
): Promise<ResourceResponse> {
	const url = `/api/tenant-resources/get-resources`

	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({ queryParams }),
		})

		if (!response.ok) {
			throw new Error('Network response was not ok')
		}

		const data: ResourceResponse = (await response.json()) as ResourceResponse
		return data
	} catch {
		console.error('Error fetching Resources')
		return {
			resources: [],
			total: '1',
			countries: [],
			limit: 25,
			states: [],
			cities: [],
		}
	}
}
