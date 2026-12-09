import { checkRouteRateLimit } from './checkRouteRateLimit'
import { consumeRateLimit } from './store'

jest.mock('./store', () => ({ consumeRateLimit: jest.fn() }))

const consume = jest.mocked(consumeRateLimit)

beforeEach(() => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NODE_ENV: 'production',
	})
	delete process.env.RATE_LIMIT_CLIENT_IP_HEADER
	consume.mockReset().mockResolvedValue(true)
})

afterEach(() => jest.restoreAllMocks())

function request(headers: HeadersInit = {}): Request {
	return new Request('https://example.test/api/review/flag-review', { headers })
}

it('uses the configured ingress header and normalizes mapped IPv4 addresses', async () => {
	process.env.RATE_LIMIT_CLIENT_IP_HEADER = 'x-client-ip'
	const response = await checkRouteRateLimit(
		request({
			'x-client-ip': '::ffff:192.0.2.8',
			'x-forwarded-for': '192.0.2.9',
		}),
		'report-review',
	)
	expect(response).toBeNull()
	expect(consume).toHaveBeenCalledWith('report-review', '192.0.2.8', 10, 60)
})

it.each(['', '192.0.2.2, 192.0.2.3', 'fe80::1%eth0'])(
	'rejects a missing or invalid ingress address (%s)',
	async (ip) => {
		const response = await checkRouteRateLimit(
			request({ 'x-rtl-client-ip': ip, 'x-forwarded-for': '192.0.2.2' }),
			'report-review',
		)
		expect(response?.status).toBe(503)
		expect(consume).not.toHaveBeenCalled()
	},
)

it('returns 429 with no-store when a budget runs out', async () => {
	consume.mockResolvedValue(false)
	const response = await checkRouteRateLimit(
		request({ 'x-rtl-client-ip': '2001:db8::1' }),
		'review-code',
	)
	expect(response?.status).toBe(429)
	expect(response?.headers.get('Cache-Control')).toBe('no-store')
})

it('keeps reads available and rejects protected actions when the database is unavailable', async () => {
	consume.mockRejectedValue({ code: 'ECONNREFUSED' })
	const log = jest.spyOn(console, 'error').mockImplementation(() => {})
	const incoming = request({ 'x-rtl-client-ip': '192.0.2.2' })

	await expect(checkRouteRateLimit(incoming, 'browse')).resolves.toBeNull()
	for (const scope of [
		'submit-review',
		'report-review',
		'review-code',
		'revalidate',
	] as const) {
		const response = await checkRouteRateLimit(incoming, scope)
		expect(response?.status).toBe(503)
	}
	expect(log).toHaveBeenCalledWith('API rate-limit store unavailable', {
		scope: 'browse',
		code: 'ECONNREFUSED',
	})
})
