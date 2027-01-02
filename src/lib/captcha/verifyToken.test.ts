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

describe('staging verification failures', () => {
	beforeEach(() => {
		jest.replaceProperty(process, 'env', {
			...process.env,
			NODE_ENV: 'production',
			NEXT_PUBLIC_ENVIRONMENT: 'development',
		})
		jest.spyOn(console, 'info').mockImplementation(() => {})
	})

	it.each([
		[
			{ success: false, 'error-codes': ['invalid-input-secret'] },
			'invalid-secret',
		],
		[
			{ success: false, 'error-codes': ['timeout-or-duplicate'] },
			'expired-or-reused-token',
		],
		[
			{
				success: true,
				action: requirements.action,
				score: 0.9,
				'error-codes': ['Over free quota.'],
			},
			'over-quota',
		],
		[{ success: false, 'error-codes': ['private-error'] }, 'provider-error'],
		[{ success: false }, 'verification-failed'],
		[{ success: true, action: 'private-action', score: 1 }, 'action-mismatch'],
		[{ success: true, action: requirements.action }, 'invalid-score'],
	] as const)(
		'categorizes %j without copying provider data',
		async (result, reason) => {
			jest
				.spyOn(global, 'fetch')
				.mockResolvedValue(
					Response.json({ ...result, hostname: 'private.test' }),
				)
			await expect(verifyToken('private-token', requirements)).resolves.toBe(
				false,
			)
			expect(jest.mocked(console.info).mock.calls).toEqual([
				['Staging reCAPTCHA rejected', { action: requirements.action, reason }],
			])
		},
	)

	it('rejects missing inputs before contacting the provider', async () => {
		const fetcher = jest.spyOn(global, 'fetch')
		await expect(verifyToken(' ', requirements)).resolves.toBe(false)
		delete process.env.CAPTCHA_SECRET_KEY
		await expect(verifyToken('private-token', requirements)).resolves.toBe(
			false,
		)
		expect(fetcher).not.toHaveBeenCalled()
		expect(jest.mocked(console.info).mock.calls).toEqual([
			[
				'Staging reCAPTCHA rejected',
				{ action: requirements.action, reason: 'missing-token' },
			],
			[
				'Staging reCAPTCHA rejected',
				{ action: requirements.action, reason: 'missing-secret' },
			],
		])
	})

	it('keeps HTTP error response bodies out of the logs', async () => {
		jest
			.spyOn(global, 'fetch')
			.mockResolvedValue(new Response('private-detail', { status: 503 }))
		await expect(verifyToken('private-token', requirements)).resolves.toBe(
			false,
		)
		expect(jest.mocked(console.info).mock.calls).toEqual([
			[
				'Staging reCAPTCHA rejected',
				{ action: requirements.action, reason: 'provider-http-error' },
			],
		])
	})

	it('does not log exception details when verification is unavailable', async () => {
		jest.spyOn(global, 'fetch').mockRejectedValue(new Error('private-detail'))
		await expect(verifyToken('private-token', requirements)).resolves.toBe(
			false,
		)
		expect(jest.mocked(console.info).mock.calls).toEqual([
			[
				'Staging reCAPTCHA rejected',
				{
					action: requirements.action,
					reason: 'provider-unavailable-or-invalid-response',
				},
			],
		])
	})

	it('keeps failures silent in production', async () => {
		process.env.NEXT_PUBLIC_ENVIRONMENT = 'production'
		jest
			.spyOn(global, 'fetch')
			.mockResolvedValue(Response.json({ success: false }))
		await expect(verifyToken('private-token', requirements)).resolves.toBe(
			false,
		)
		expect(console.info).not.toHaveBeenCalled()
	})
})
