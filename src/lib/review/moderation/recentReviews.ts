import type { RecentReviews } from '@/util/interfaces/Interfaces'
import sql from '@/lib/db'
import type { ISql } from 'postgres'

const SPAM_WINDOW_HOURS = 24

export async function checkForLandlordSpam(
	landlord: string,
	countryCode: string,
	query: ISql = sql,
): Promise<boolean> {
	const recentReviews = await query<{ landlord: string | null }[]>`
		SELECT landlord
		FROM recent_review
		WHERE country_code = ${countryCode}
			AND created_at >= now() - ${SPAM_WINDOW_HOURS}::integer * INTERVAL '1 hour'
		ORDER BY created_at DESC, id DESC
		LIMIT 25;
	`

	const normalizedLandlord = landlord.trim().toLocaleUpperCase()
	const matchesLandlord = (review: { landlord: string | null }) =>
		review.landlord?.trim().toLocaleUpperCase() === normalizedLandlord
	const occurrences = recentReviews.filter(matchesLandlord).length

	if (occurrences >= 5) {
		return true
	}

	const recentEntries = recentReviews.slice(0, 2)

	return recentEntries.length === 2 && recentEntries.every(matchesLandlord)
}

export async function getRecentReviews(): Promise<Array<RecentReviews>> {
	const recentReviews: RecentReviews[] = await sql`
		SELECT id, landlord, created_at
		FROM recent_review
		ORDER BY created_at DESC, id DESC
		LIMIT 25;
	`
	return recentReviews
}

export async function pruneRecentReviews() {
	// Keep the dashboard's latest 25 reviews even after the spam window expires.
	await sql`
		DELETE FROM recent_review
		WHERE created_at < now() - ${SPAM_WINDOW_HOURS}::integer * INTERVAL '1 hour'
			AND id NOT IN (
				SELECT id FROM recent_review ORDER BY created_at DESC, id DESC LIMIT 25
			)
	`
}
