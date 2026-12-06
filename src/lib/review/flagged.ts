import type { Review } from '@/util/interfaces/Interfaces'
import sql from '../db'
import { publicReviewColumns } from './publicReviewSql'

export type ReviewReport = {
	id: number
	reason: string
	reported_at: string | null
}

export type FlaggedReview = Review & { report_history: ReviewReport[] }

export async function getFlagged(): Promise<FlaggedReview[]> {
	return sql<FlaggedReview[]>`
		SELECT
			${publicReviewColumns},
			flagged, flagged_reason, admin_approved, moderator,
			delete_date, delete_reason, deleted_by, restore_date, restore_reason, restored_by,
			COALESCE((
				SELECT jsonb_agg(
					jsonb_build_object('id', id, 'reason', reason, 'reported_at', reported_at)
					ORDER BY id DESC
				)
				FROM review_report
				WHERE review_id = review.id
			), '[]'::jsonb) AS report_history
		FROM review
		WHERE flagged = true AND delete_date IS NULL
	`
}
