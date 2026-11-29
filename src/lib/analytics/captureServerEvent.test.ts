import { after } from 'next/server'
import { PostHog } from 'posthog-node'
import { captureServerEvent } from './captureServerEvent'

jest.mock('next/server', () => ({ after: jest.fn() }))
jest.mock('posthog-node', () => ({ PostHog: jest.fn() }))

const schedule = jest.mocked(after)
const captureImmediate = jest
	.fn<Promise<void>, Parameters<PostHog['captureImmediate']>>()
	.mockResolvedValue(undefined)

beforeEach(() => {
	jest.replaceProperty(process, 'env', {
		...process.env,
		NEXT_PUBLIC_ENVIRONMENT: 'production',
		NEXT_PUBLIC_POSTHOG_KEY: 'test-key',
		NEXT_PUBLIC_POSTHOG_HOST: 'https://posthog.example.test',
	})
	jest
		.mocked(PostHog)
		.mockImplementation(() => ({ captureImmediate }) as unknown as PostHog)
})

afterEach(() => {
	jest.restoreAllMocks()
	jest.clearAllMocks()
})

it('sends an anonymous server outcome after the response', async () => {
	captureServerEvent('review_saved', { ai_flagged: true })
	expect(captureImmediate).not.toHaveBeenCalled()
	const task = schedule.mock.calls[0][0]
	if (typeof task !== 'function') throw new Error('Expected an after callback')
	await task()
	expect(captureImmediate).toHaveBeenCalledWith({
		event: 'review_saved',
		properties: { ai_flagged: true },
		options: { process_person_profile: false },
	})
})

it('skips server outcomes when configuration is absent or development is active', () => {
	delete process.env.NEXT_PUBLIC_POSTHOG_KEY
	captureServerEvent('review_saved', { ai_flagged: false })
	process.env.NEXT_PUBLIC_POSTHOG_KEY = 'test-key'
	process.env.NEXT_PUBLIC_ENVIRONMENT = 'development'
	captureServerEvent('review_saved', { ai_flagged: false })
	expect(schedule).not.toHaveBeenCalled()
})
