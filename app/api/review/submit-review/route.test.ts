import { verifyToken } from '@/lib/captcha/verifyToken'
import { submitReview } from '@/lib/review/mutations/createReview'
import { checkRouteRateLimit } from '@/lib/rateLimiting/checkRouteRateLimit'
import { POST } from './route'

jest.mock('@/lib/captcha/verifyToken', () => ({ verifyToken: jest.fn() }))
jest.mock('@/lib/review/mutations/createReview', () => ({
	submitReview: jest.fn(),
}))
jest.mock('@/lib/rateLimiting/checkRouteRateLimit', () => ({
	checkRouteRateLimit: jest.fn(),
}))

const review = {
	landlord: ' Example Owner ',
	country_code: 'ca',
	city: 'Toronto',
	state: 'ON',
	zip: 'M5V 3A8',
	review: '',
	repair: 1,
	health: 2,
	stability: 3,
	privacy: 4,
	respect: 5,
}

function submit(body: unknown) {
	return POST(
		new Request('http://localhost/api/review/submit-review', {
			method: 'POST',
			body: JSON.stringify({ captchaToken: 'test-token', review: body }),
		}),
	)
}

beforeEach(() => {
	jest.resetAllMocks()
	jest.mocked(verifyToken).mockResolvedValue(true)
	jest.mocked(checkRouteRateLimit).mockResolvedValue(null)
})

it('checks the submission budget before CAPTCHA', async () => {
	jest
		.mocked(checkRouteRateLimit)
		.mockResolvedValue(new Response(null, { status: 429 }))

	expect((await submit(review)).status).toBe(429)
	expect(checkRouteRateLimit).toHaveBeenCalledWith(
		expect.any(Request),
		'submit-review',
	)
	expect(verifyToken).not.toHaveBeenCalled()
	expect(submitReview).not.toHaveBeenCalled()
})

it.each([
	['missing fields', {}],
	['blank landlord', { ...review, landlord: '  ' }],
	['invalid country', { ...review, country_code: 'ZZ' }],
	['missing state', { ...review, state: undefined }],
	['invalid postal code', { ...review, zip: '12345' }],
	['out-of-range rating', { ...review, repair: 6 }],
	['negative rent', { ...review, rent: -1 }],
	['oversized review', { ...review, review: 'a'.repeat(1001) }],
])('rejects %s before CAPTCHA or submission', async (_label, body) => {
	const response = await submit(body)

	expect(response.status).toBe(400)
	await expect(response.json()).resolves.toEqual({
		message: 'Invalid review fields',
	})
	expect(verifyToken).not.toHaveBeenCalled()
	expect(submitReview).not.toHaveBeenCalled()
})

it.each([
	{ country: 'ca', zip: 'm5v 3a8', storedZip: 'M5V3A8' },
	{ country: 'IE', zip: '', storedZip: '' },
])(
	'accepts a rating-only submission for $country',
	async ({ country, zip, storedZip }) => {
		const saved = {
			success: true,
			message: 'Review successfully added',
			user_code: 'test-code',
			review_id: 5,
		}
		jest.mocked(submitReview).mockResolvedValue(saved)

		const response = await submit({
			...review,
			country_code: country,
			zip,
			admin_edited: true,
		})

		expect(response.status).toBe(200)
		await expect(response.json()).resolves.toEqual(saved)
		expect(submitReview).toHaveBeenCalledWith({
			...review,
			landlord: 'EXAMPLE OWNER',
			city: 'TORONTO',
			country_code: country.toUpperCase(),
			zip: storedZip,
			rent: null,
		})
	},
)
