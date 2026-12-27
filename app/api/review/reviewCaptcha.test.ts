import { submitReview } from '@/lib/review/mutations/createReview'
import { reportReview } from '@/lib/review/mutations/reportReview'
import { POST as submit } from './submit-review/route'
import { POST as report } from './flag-review/route'

jest.mock('@/lib/review/mutations/createReview', () => ({
	submitReview: jest.fn(),
}))
jest.mock('@/lib/review/mutations/reportReview', () => ({
	reportReview: jest.fn(),
}))
jest.mock('@/lib/rateLimiting/checkRouteRateLimit', () => ({
	checkRouteRateLimit: jest.fn().mockResolvedValue(null),
}))

const submission = {
	review: {
		landlord: 'Example Owner',
		country_code: 'CA',
		city: 'Toronto',
		state: 'ON',
		zip: 'M5V 3A8',
		review: '',
		repair: 1,
		health: 2,
		stability: 3,
		privacy: 4,
		respect: 5,
	},
}
const flag = { id: 5, flagged_reason: 'address' }

beforeEach(() => {
	jest.clearAllMocks()
	jest.replaceProperty(process, 'env', {
		...process.env,
		CAPTCHA_SECRET_KEY: 'fixture',
		CAPTCHA_SUBMIT_MIN_SCORE: '0.6',
		CAPTCHA_REPORT_MIN_SCORE: '0.4',
	})
	jest.mocked(reportReview).mockResolvedValue(5)
	jest.mocked(submitReview).mockResolvedValue({
		success: true,
		message: 'Review successfully added',
		user_code: 'test-code',
		review_id: 5,
	})
})

afterEach(() => jest.restoreAllMocks())

describe.each([
	{
		route: 'submit-review',
		handler: submit,
		body: submission,
		action: 'review_form',
		other: 'report_modal',
		minimum: 0.6,
		mutation: submitReview,
	},
	{
		route: 'flag-review',
		handler: report,
		body: flag,
		action: 'report_modal',
		other: 'review_form',
		minimum: 0.4,
		mutation: reportReview,
	},
])('$route', ({ route, handler, body, action, other, minimum, mutation }) => {
	function request(providerAction: string, score: number) {
		jest
			.spyOn(global, 'fetch')
			.mockResolvedValue(
				Response.json({ success: true, action: providerAction, score }),
			)
		return handler(
			new Request('http://localhost/api/review/' + route, {
				method: 'POST',
				body: JSON.stringify({
					...body,
					captchaToken: 'token',
					action: providerAction,
					minimumScore: 0,
				}),
			}),
		)
	}

	it('accepts the correct action at its configured threshold', async () => {
		expect((await request(action, minimum)).status).toBe(200)
		expect(mutation).toHaveBeenCalledTimes(1)
	})

	it('rejects a token for the other action even at the maximum score', async () => {
		expect((await request(other, 1)).status).toBe(401)
		expect(mutation).not.toHaveBeenCalled()
	})

	it('rejects a score below the server threshold', async () => {
		expect((await request(action, minimum - 0.01)).status).toBe(401)
		expect(mutation).not.toHaveBeenCalled()
	})

	it.each([undefined, '', '0', 'invalid', '1.1', '-1'])(
		'defaults to 0.5 with setting %s',
		async (value) => {
			for (const name of [
				'CAPTCHA_SUBMIT_MIN_SCORE',
				'CAPTCHA_REPORT_MIN_SCORE',
			]) {
				if (value === undefined) delete process.env[name]
				else process.env[name] = value
			}
			expect((await request(action, 0.49)).status).toBe(401)
			expect(mutation).not.toHaveBeenCalled()
			expect((await request(action, 0.5)).status).toBe(200)
		},
	)
})
