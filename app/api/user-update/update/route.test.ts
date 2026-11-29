import { userUpdateReview } from '@/lib/review/mutations/userUpdateReview'
import { Message } from '@/lib/review/types/Responses'
import { POST } from './route'

jest.mock('@/lib/review/mutations/userUpdateReview', () => ({
	userUpdateReview: jest.fn(),
}))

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
	expect(userUpdateReview).toHaveBeenCalledWith(5, review, 'test-code')
})
