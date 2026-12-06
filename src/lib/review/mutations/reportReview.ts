import sql from '@/lib/db'

export async function reportReview(
	id: number,
	reason: string,
): Promise<number | null> {
	reason = reason.length > 250 ? `${reason.substring(0, 250)}...` : reason
	const [report] = await sql<{ review_id: number }[]>`
		WITH flagged_review AS (
			UPDATE review SET flagged = true
			WHERE id = ${id} AND delete_date IS NULL
			RETURNING id
		)
		INSERT INTO review_report (review_id, reason)
		SELECT id, ${reason} FROM flagged_review
		RETURNING review_id
	`

	return report?.review_id ?? null
}
