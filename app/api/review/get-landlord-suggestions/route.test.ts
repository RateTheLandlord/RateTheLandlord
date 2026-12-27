import sql from '@/lib/db'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'
import { OPTIONS, POST } from './route'

jest.mock('@/lib/db', () => jest.fn())
jest.mock('@/lib/rateLimiting/checkRouteRateLimit', () => ({
	checkRouteRateLimit: jest.fn(),
}))

const query = sql as unknown as jest.Mock<
	Promise<unknown[]>,
	[TemplateStringsArray, ...unknown[]]
>
const budget = jest.mocked(checkRouteRateLimit)
const url = 'http://localhost/api/review/get-landlord-suggestions'
const headers = { Origin: 'https://site.test' }

beforeEach(() => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		ORIGIN_URL: headers.Origin,
	})
	jest.resetAllMocks()
	budget.mockResolvedValue(null)
})
afterEach(() => jest.restoreAllMocks())

function suggest(body: unknown) {
	return POST(
		new Request(url, {
			method: 'POST',
			headers,
			body: typeof body === 'string' ? body : JSON.stringify(body),
		}),
	)
}

it.each([
	['  @Dupré & Sons  ', '%DUPRÉ & SONS%'],
	['A_B', '%A\\_B%'],
	['a'.repeat(150), '%' + 'A'.repeat(150) + '%'],
])(
	'normalizes a valid landlord name "%s" and returns public fields',
	async (input, pattern) => {
		const row = { landlord: 'EXAMPLE', state: 'ON', country_code: 'CA' }
		query.mockResolvedValue([{ ...row, internal: true }])
		const res = await suggest({ input })
		expect(budget).toHaveBeenCalledWith(expect.any(Request), 'browse')
		expect(query.mock.calls[0][1]).toEqual(pattern)
		expect(res.headers.get('Access-Control-Allow-Origin')).toBe(headers.Origin)
		await expect(res.json()).resolves.toEqual([row])
	},
)

it.each([
	'{',
	null,
	{},
	...[null, [], 4, {}, '  ', '%#', 'a\0b', 'a'.repeat(151)].map((input) => ({
		input,
	})),
])('rejects invalid autocomplete input before querying (%j)', async (body) => {
	const res = await suggest(body)
	expect(res.status).toBe(400)
	expect(res.headers.get('Access-Control-Allow-Origin')).toBe(headers.Origin)
	expect(query).not.toHaveBeenCalled()
})

it('keeps preflights free and returns a CORS-enabled 429 before parsing', async () => {
	expect(OPTIONS(new Request(url, { headers, method: 'OPTIONS' })).status).toBe(
		204,
	)
	expect(budget).not.toHaveBeenCalled()
	budget.mockResolvedValue(
		new Response(null, {
			status: 429,
			headers: { 'Cache-Control': 'no-store' },
		}),
	)
	const response = await suggest('{')
	expect(response.status).toBe(429)
	expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
		headers.Origin,
	)
	expect(response.headers.get('Cache-Control')).toBe('no-store')
	expect(query).not.toHaveBeenCalled()
})
