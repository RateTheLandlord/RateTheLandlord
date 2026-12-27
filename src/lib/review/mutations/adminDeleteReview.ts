import sql from '@/lib/db'
import dayjs from 'dayjs'
import type { DeletedReview } from '@/util/interfaces/Interfaces'

export async function getDeleted(): Promise<DeletedReview[]> {
	return sql<DeletedReview[]>`
		SELECT id, landlord, review, admin_approved, delete_date, delete_reason,
			restore_reason, restored_by
		FROM review
		WHERE delete_date IS NOT NULL
	`
}

export async function restoreReview(
	id: number,
	deletionDate: string,
	reason: string | null,
	adminId: string,
): Promise<boolean> {
	const date = dayjs().format('DD/MM/YYYY')
	const result = await sql`
		UPDATE review
		SET delete_date = NULL, delete_reason = NULL, deleted_by = NULL,
			restore_date = ${date}, restore_reason = ${reason},
			restored_by = array_prepend(${adminId + ' on ' + date}::text, restored_by)
		WHERE id = ${id} AND delete_date = ${deletionDate}
	`
	return result.count > 0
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
