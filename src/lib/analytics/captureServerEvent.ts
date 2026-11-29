import { after } from 'next/server'
import { PostHog } from 'posthog-node'

let posthog: PostHog | undefined

export function captureServerEvent(
	event: string,
	properties: Record<string, boolean>,
) {
	const key = process.env.NEXT_PUBLIC_POSTHOG_KEY
	const host = process.env.NEXT_PUBLIC_POSTHOG_HOST
	if (process.env.NEXT_PUBLIC_ENVIRONMENT !== 'production' || !key || !host) {
		return
	}

	after(async () => {
		try {
			posthog ??= new PostHog(key, {
				host,
				requestTimeout: 3000,
				disableGeoip: true,
			})
			await posthog.captureImmediate({
				event,
				properties,
				options: { process_person_profile: false },
			})
		} catch {
			console.error(`Unable to capture server event: ${event}`)
		}
	})
}
