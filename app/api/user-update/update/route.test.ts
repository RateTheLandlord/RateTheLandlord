import { userUpdateReview } from '@/lib/review/mutations/userUpdateReview'
import { Message } from '@/lib/review/types/Responses'
import { userDeleteReview } from '@/lib/review/mutations/userDeleteReview'
import { checkRouteRateLimit } from '@/util/routeHandlerRateLimit'
import { POST as deleteReview } from '../delete/route'
import { POST } from './route'

jest.mock('@/lib/review/mutations/userUpdateReview', () => ({
	userUpdateReview: jest.fn(),
}))
jest.mock('@/lib/review/mutations/userDeleteReview', () => ({
	userDeleteReview: jest.fn(),
}))

it('keeps ordinary API traffic out of the review-code request budget', async () => {
	const result = { success: true, message: Message.SUCCESS }
	jest.mocked(userDeleteReview).mockResolvedValue(result)
	const request = new Request('http://localhost/api/user-update/delete', {
		method: 'POST',
		headers: { 'x-real-ip': '192.0.2.10' },
		body: JSON.stringify({ id: 5, user_code: 'test-code' }),
	})
	expect(checkRouteRateLimit(request, 1)).toBeNull()
	expect(checkRouteRateLimit(request, 1)?.status).toBe(429)

	const response = await deleteReview(request)
	expect(response.status).toBe(200)
	await expect(response.json()).resolves.toEqual(result)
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
