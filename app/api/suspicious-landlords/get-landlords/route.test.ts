import { POST as listFlaggedKeywords } from '@/app/api/flagged-keywords/get-flagged-keywords/route'
import sql from '@/lib/db'
import type { SessionData } from '@auth0/nextjs-auth0/types'
import { GET as getLandlordWarning } from '../get-suspicious-landlord/route'
import { POST as listSuspiciousLandlords } from './route'

jest.mock('@/lib/auth0', () => ({
	auth0: { getSession: () => mockGetSession() },
}))
jest.mock('@/lib/db', () => jest.fn())
jest.mock('@/lib/rateLimiting/checkRouteRateLimit', () => ({
	checkRouteRateLimit: jest.fn().mockResolvedValue(null),
}))

const mockGetSession = jest.fn<Promise<SessionData | null>, []>()
const query = sql as unknown as jest.Mock<
	Promise<unknown[]>,
	[TemplateStringsArray, ...unknown[]]
>

beforeEach(() => {
	mockGetSession.mockReset()
	query.mockReset()
})

function adminSession(role: string) {
	return {
		user: { sub: 'test-user', role },
		tokenSet: { accessToken: 'mock', expiresAt: 1 },
		internal: { sid: 'test-session', createdAt: 0 },
	}
}

describe.each([
	{
		list: listFlaggedKeywords,
		key: 'keywords',
		row: { keyword: 'example', reason: 'Test' },
	},
	{
		list: listSuspiciousLandlords,
		key: 'landlords',
		row: { landlord: 'Example', message: 'Test' },
	},
])('$key moderation list', ({ list, key, row }) => {
	const request = new Request('http://localhost/', { method: 'POST' })

	it('requires a session', async () => {
		mockGetSession.mockResolvedValue(null)
		expect((await list(request)).status).toBe(401)
		expect(query).not.toHaveBeenCalled()
	})

	it('requires the admin role', async () => {
		mockGetSession.mockResolvedValue(adminSession('USER'))
		expect((await list(request)).status).toBe(401)
		expect(query).not.toHaveBeenCalled()
	})

	it('returns the list to an admin', async () => {
		mockGetSession.mockResolvedValue(adminSession('ADMIN'))
		query.mockResolvedValueOnce([row]).mockResolvedValueOnce([{ count: '1' }])

		const response = await list(request)
		expect(response.status).toBe(200)
		expect(response.headers.get('Cache-Control')).toBe('private, no-store')
		await expect(response.json()).resolves.toEqual({ [key]: [row], total: '1' })
	})
})

it('returns the public landlord warning message without requiring a session', async () => {
	query.mockResolvedValueOnce([{ message: 'Test warning' }])
	const response = await getLandlordWarning(
		new Request('http://localhost/?landlord=Example'),
	)
	await expect(response.json()).resolves.toEqual({ message: 'Test warning' })
	expect(mockGetSession).not.toHaveBeenCalled()
	expect(query.mock.calls[0][0][0]).toMatch(
		/SELECT message\s+FROM spam_landlords/,
	)
})
