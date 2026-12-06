exports.up = async function (DB) {
	await DB`
		CREATE TABLE review_report (
			id SERIAL PRIMARY KEY,
			review_id INTEGER NOT NULL REFERENCES review(id) ON DELETE CASCADE,
			reason TEXT NOT NULL,
			reported_at TIMESTAMPTZ DEFAULT clock_timestamp()
		);
	`
	// The old field recorded neither the origin nor the time of the flag.
	await DB`
		INSERT INTO review_report (review_id, reason, reported_at)
		SELECT id, flagged_reason, NULL
		FROM review
		WHERE NULLIF(btrim(flagged_reason), '') IS NOT NULL;
	`
	await DB`
		CREATE INDEX idx_review_report_review_id_id ON review_report (review_id, id DESC);
	`
}
