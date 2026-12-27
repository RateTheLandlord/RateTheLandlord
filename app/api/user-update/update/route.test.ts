import { userUpdateReview } from '@/lib/review/mutations/userUpdateReview'
import { Message } from '@/lib/review/types/Responses'
import { userDeleteReview } from '@/lib/review/mutations/userDeleteReview'
import { consumeRateLimit } from '@/lib/rateLimiting/store'
import { POST as browseReviews } from '../../review/get-filter-options/route'
import { POST as deleteReview } from '../delete/route'
import { POST } from './route'

jest.mock('@/lib/review/mutations/userUpdateReview', () => ({
	userUpdateReview: jest.fn(),
}))
jest.mock('@/lib/review/mutations/userDeleteReview', () => ({
	userDeleteReview: jest.fn(),
}))
jest.mock('@/lib/rateLimiting/store', () => ({
	consumeRateLimit: jest.fn(),
}))
jest.mock('@/lib/review/filters', () => ({ filterOptions: jest.fn() }))

beforeEach(() => {
	jest.mocked(consumeRateLimit).mockReset().mockResolvedValue(true)
})

it('keeps ordinary API traffic out of the review-code request budget', async () => {
	const result = { success: true, message: Message.SUCCESS }
	jest.mocked(userDeleteReview).mockResolvedValue(result)
	jest
		.mocked(consumeRateLimit)
		.mockImplementation((scope) => Promise.resolve(scope !== 'browse'))
	const headers = { 'x-forwarded-for': '192.0.2.10' }
	const browseRequest = new Request(
		'http://localhost/api/review/get-filter-options',
		{
			method: 'POST',
			headers,
		},
	)
	const request = new Request('http://localhost/api/user-update/delete', {
		method: 'POST',
		headers,
		body: JSON.stringify({ id: 5, user_code: 'test-code' }),
	})
	expect((await browseReviews(browseRequest)).status).toBe(429)

	const response = await deleteReview(request)
	expect(response.status).toBe(200)
	await expect(response.json()).resolves.toEqual(result)
	expect(consumeRateLimit).toHaveBeenNthCalledWith(
		1,
		'browse',
		'192.0.2.10',
		60,
		60,
	)
	expect(consumeRateLimit).toHaveBeenNthCalledWith(
		2,
		'review-code',
		'192.0.2.10',
		20,
		60,
	)
})

it('lets an author save a rating-only edit with the existing review code', async () => {
	const result = { success: true, message: Message.SUCCESS }
	jest.mocked(userUpdateReview).mockResolvedValue(result)
	const review = {
		landlord: 'Owner',
		review: '',
		repair: '4',
		health: '3',
		stability: '3',
		privacy: '3',
		respect: '3',
		rent: null,
	}
	const request = new Request('http://localhost/api/user-update/update', {
		method: 'POST',
		body: JSON.stringify({ id: 5, user_code: 'test-code', review }),
	})

	const response = await POST(request)

	expect(response.status).toBe(200)
	await expect(response.json()).resolves.toEqual(result)
	expect(userUpdateReview).toHaveBeenCalledWith(
		5,
		review,
		'test-code',
		undefined,
	)
})

it.each([
	{
		handler: POST,
		mutation: userUpdateReview,
		review: {
			landlord: 'Owner',
			review: 'Review text',
			repair: 4,
			health: 3,
			stability: 3,
			privacy: 3,
			respect: 3,
			rent: null,
		},
	},
	{ handler: deleteReview, mutation: userDeleteReview, review: undefined },
])(
	'forwards a one-time verification token for a code retry',
	async ({ handler, mutation, review }) => {
		const result = { success: true, message: Message.SUCCESS }
		jest.mocked(mutation).mockResolvedValue(result)
		const response = await handler(
			new Request('http://localhost/', {
				method: 'POST',
				body: JSON.stringify({
					id: 5,
					user_code: 'test-code',
					review,
					captchaToken: 'verification-token',
				}),
			}),
		)

		expect(response.status).toBe(200)
		const args = review
			? [5, review, 'test-code', 'verification-token']
			: [5, 'test-code', 'verification-token']
		expect(mutation).toHaveBeenLastCalledWith(...args)
	},
)

describe.each([
	['update', POST],
	['delete', deleteReview],
] as const)('%s request body', (route, handler) => {
	it.each(['{', 'null', '[]', 'false', '"abc"', '{}'])(
		'rejects %s before calling a mutation',
		async (body) => {
			jest.clearAllMocks()
			const response = await handler(
				new Request('http://localhost/api/user-update/' + route, {
					method: 'POST',
					headers: { 'x-forwarded-for': '192.0.2.10' },
					body,
				}),
			)
			expect(response.status).toBe(400)
			await expect(response.json()).resolves.toEqual({
				error: 'INVALID_REQUEST_BODY',
			})
			expect(userUpdateReview).not.toHaveBeenCalled()
			expect(userDeleteReview).not.toHaveBeenCalled()
		},
	)
})
