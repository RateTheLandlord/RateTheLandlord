import sql from '@/lib/db'
import { Message } from '@/lib/review/types/Responses'
import { NextRequest } from 'next/server'
import { POST } from './route'

jest.mock('@/lib/auth0', () => ({
	auth0: { withApiAuthRequired: (handler: unknown) => handler },
}))
jest.mock('@/util/routeHandlerAdmin', () => ({
	getAdminRouteAuth: () => ({ authorized: true }),
}))
jest.mock('@/lib/db', () => ({ __esModule: true, default: jest.fn() }))

const query = sql as unknown as jest.Mock

it.each([
	{ count: 1, status: 200, success: true, message: Message.SUCCESS },
	{ count: 0, status: 404, success: false, message: Message.NOT_FOUND },
])(
	'returns $status when the update matches $count review rows',
	async ({ count, status, success, message }) => {
		query.mockResolvedValue({ count })
		const request = new NextRequest('http://localhost/api/review/edit-review', {
			method: 'POST',
			body: JSON.stringify({
				id: 5,
				landlord: 'Owner',
				country_code: 'CA',
				city: 'Toronto',
				state: 'ON',
				zip: 'M5V3A8',
			}),
		})

		const response = await POST(request, {})
		if (!(response instanceof Response)) throw new Error('Expected a response')

		expect(response.status).toBe(status)
		await expect(response.json()).resolves.toEqual({ success, message })
	},
)
