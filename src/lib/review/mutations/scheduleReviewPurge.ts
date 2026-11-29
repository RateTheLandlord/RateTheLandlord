import cron from 'node-cron'
import { purgeDueReviews } from './adminDeleteReview'

export function scheduleReviewPurge(): void {
	cron.schedule(
		'0 0 * * *',
		async () => {
			const deletedCount = await purgeDueReviews()
			if (deletedCount > 0) {
				console.info('Purged scheduled reviews', { deletedCount })
			}
		},
		{ noOverlap: true },
	)
}
