import sql from '@/lib/db'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'
import { POST } from './route'

jest.mock('@/lib/db', () => jest.fn())
jest.mock('@/lib/rateLimiting/checkRouteRateLimit', () => ({
	checkRouteRateLimit: jest.fn(),
}))

const query = sql as unknown as jest.Mock<
	unknown[],
	[TemplateStringsArray, ...unknown[]]
>
const budget = jest.mocked(checkRouteRateLimit)
function list(body: unknown) {
	return POST(
		new Request('http://localhost/api/tenant-resources/get-resources', {
			method: 'POST',
			body: typeof body === 'string' ? body : JSON.stringify(body),
		}),
	)
}

beforeEach(() => {
	jest.resetAllMocks()
	budget.mockResolvedValue(null)
	query.mockImplementation(([statement]) => {
		if (statement.includes('SELECT COUNT')) return [{ count: '250' }]
		if (statement.includes('SELECT *')) return [{ id: 3, name: 'Tenant help' }]
		return []
	})
})

it.each([
	{ queryParams: undefined, limit: 25, offset: 0 },
	{
		queryParams: { page: 2, limit: '25', search: 'Tenant', sort: 'az' },
		limit: 25,
		offset: 25,
	},
	{ queryParams: { page: '3', limit: '1000' }, limit: 100, offset: 200 },
	{ queryParams: { page: 10000, limit: 100 }, limit: 100, offset: 999900 },
	{ queryParams: { page: 1, limit: 1 }, limit: 1, offset: 0 },
])(
	'bounds the directory query and reports the effective limit for $queryParams',
	async ({ queryParams, limit, offset }) => {
		const res = await list({ queryParams })
		expect(res.status).toBe(200)
		expect(budget).toHaveBeenCalledWith(expect.any(Request), 'browse')
		const select = query.mock.calls.find(([statement]) =>
			statement[0].includes('SELECT *'),
		)
		expect(select?.slice(-2)).toEqual([limit, offset])
		await expect(res.json()).resolves.toMatchObject({
			resources: [{ id: 3, name: 'Tenant help' }],
			limit: String(limit),
		})
	},
)

it.each([
	'{',
	null,
	[],
	{ queryParams: null },
	{ queryParams: 'bad' },
	{ queryParams: [] },
	...[
		{ page: 0 },
		{ page: 10001 },
		{ page: 1.5 },
		{ page: 1e40 },
		{ limit: '-1' },
		{ limit: null },
		{ limit: false },
		{ limit: '1e2' },
		{ limit: '0' },
		{ search: [] },
		{ state: 1 },
		{ country: 'A\0B' },
	].map((queryParams) => ({ queryParams })),
])('rejects malformed input before querying (%j)', async (body) => {
	expect((await list(body)).status).toBe(400)
	expect(query).not.toHaveBeenCalled()
})

it('checks the shared browse limit before reading the body', async () => {
	budget.mockResolvedValue(new Response(null, { status: 429 }))
	expect((await list('{')).status).toBe(429)
	expect(query).not.toHaveBeenCalled()
})
