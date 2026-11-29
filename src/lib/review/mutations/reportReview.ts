import sql from '@/lib/db'

export async function reportReview(
	id: number,
	reason: string,
): Promise<number | null> {
	reason = reason.length > 250 ? `${reason.substring(0, 250)}...` : reason
	const [updated] = await sql<
		{ id: number }[]
	>`UPDATE review SET flagged = true, flagged_reason = ${reason}
      WHERE id = ${id} RETURNING id;`

	return updated?.id ?? null
}
