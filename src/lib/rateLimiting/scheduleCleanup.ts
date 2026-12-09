import cron from 'node-cron'
import { deleteExpiredRateLimits } from './store'

export function scheduleRateLimitCleanup(): void {
	cron.schedule('*/5 * * * *', deleteExpiredRateLimits, { noOverlap: true })
}
