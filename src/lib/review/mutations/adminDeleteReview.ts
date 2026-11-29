import sql from '@/lib/db'
import dayjs from 'dayjs'
import { Review } from '@/util/interfaces/Interfaces'

export async function getDeleted(): Promise<Review[]> {
	const reviews = await sql<
		Review[]
	>`SELECT * FROM review WHERE delete_date IS NOT NULL;`
	return reviews
}

export async function deleteReview(id: number): Promise<boolean> {
	const deleted = await sql<{ id: number }[]>`
		DELETE FROM review
		WHERE id = ${id}
		RETURNING id;
	`

	return deleted.length > 0
}

export async function purgeDueReviews(): Promise<number> {
	const today = dayjs()
	const scheduledReviews = await sql<{ id: number; delete_date: string }[]>`
		SELECT id, delete_date
		FROM review
		WHERE delete_date IS NOT NULL
	`
	let deletedCount = 0
	for (const { id, delete_date } of scheduledReviews) {
		const date = dayjs(delete_date)
		if (!date.isValid() || date.isAfter(today, 'day')) continue

		// A moderator may have restored the review or changed its deadline.
		const result = await sql`
			DELETE FROM review
			WHERE id = ${id} AND delete_date = ${delete_date}
		`
		deletedCount += result.count
	}
	return deletedCount
}
