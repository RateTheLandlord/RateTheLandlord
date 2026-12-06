import { verifyToken } from './verifyToken'

const requirements = { action: 'review_code_retry', minimumScore: 0.5 }

beforeEach(() => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		CAPTCHA_SECRET_KEY: 'fixture',
	})
})

afterEach(() => jest.restoreAllMocks())

it('keeps success-only verification available to the existing callers', async () => {
	jest
		.spyOn(global, 'fetch')
		.mockResolvedValue(Response.json({ success: true }))
	await expect(verifyToken('token')).resolves.toBe(true)
})

it.each([
	[{ success: true, action: requirements.action, score: 0.5 }, true],
	[{ success: true, action: requirements.action, score: 0.2 }, false],
	[{ success: true, action: 'review_form', score: 0.9 }, false],
	[{ success: true, action: requirements.action }, false],
	[
		{
			success: true,
			action: requirements.action,
			score: 0.9,
			'error-codes': ['Over free quota.'],
		},
		false,
	],
])(
	'checks the configured action, score, and provider result for a retry',
	async (result, expected) => {
		jest.spyOn(global, 'fetch').mockResolvedValue(Response.json(result))
		await expect(verifyToken('token', requirements)).resolves.toBe(expected)
	},
)
