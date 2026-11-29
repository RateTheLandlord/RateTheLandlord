import type { RecentReviews } from '@/util/interfaces/Interfaces'
import sql from '@/lib/db'

export async function checkForLandlordSpam(landlord: string): Promise<boolean> {
	const recentReviews = await sql<{ landlord: string | null }[]>`
		SELECT landlord
		FROM recent_review
		ORDER BY created_at DESC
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
		SELECT *
		FROM recent_review
		ORDER BY created_at DESC
		LIMIT 25;
	`
	return recentReviews
}

export async function updateRecentReviews(landlord: string) {
	await sql`INSERT INTO recent_review (landlord) VALUES (${landlord});`

	await sql`DELETE FROM recent_review WHERE created_at < (SELECT MIN(created_at) FROM (SELECT created_at FROM recent_review ORDER BY created_at DESC LIMIT 25) AS subquery)`
}
