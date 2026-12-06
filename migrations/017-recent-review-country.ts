exports.up = async function (DB) {
	await DB`
		ALTER TABLE recent_review ADD COLUMN country_code TEXT;
	`
	await DB`
		CREATE INDEX idx_recent_review_country_created_at
		ON recent_review (country_code, created_at DESC, id DESC);
	`
}
