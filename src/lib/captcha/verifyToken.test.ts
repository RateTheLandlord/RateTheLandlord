import { verifyToken } from './verifyToken'

const requirements = { action: 'review_code_retry', minimumScore: 0.5 }

beforeEach(() => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		CAPTCHA_SECRET_KEY: 'fixture',
	})
})

afterEach(() => jest.restoreAllMocks())

it('rejects success without a score and action', async () => {
	jest
		.spyOn(global, 'fetch')
		.mockResolvedValue(Response.json({ success: true }))
	await expect(verifyToken('token', requirements)).resolves.toBe(false)
})

it.each([
	[{ success: false, action: requirements.action, score: 0.9 }, false],
	[{ success: true, action: requirements.action, score: 1.1 }, false],
	[{ success: true, action: requirements.action, score: '0.9' }, false],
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

it.each(['development', 'production'])(
	'limits score logging in the %s deployment',
	async (environment) => {
		jest.replaceProperty(process, 'env', {
			...process.env,
			NODE_ENV: 'production',
			NEXT_PUBLIC_ENVIRONMENT: environment,
		})
		const info = jest.spyOn(console, 'info').mockImplementation(() => {})
		jest.spyOn(global, 'fetch').mockResolvedValue(
			Response.json({
				success: true,
				action: requirements.action,
				score: 0.3,
				hostname: 'private.test',
			}),
		)
		await expect(verifyToken('token', requirements)).resolves.toBe(false)
		if (environment === 'development') {
			expect(info.mock.calls).toEqual([
				['Staging reCAPTCHA score', { ...requirements, score: 0.3 }],
			])
		} else {
			expect(info).not.toHaveBeenCalled()
		}
	},
)
