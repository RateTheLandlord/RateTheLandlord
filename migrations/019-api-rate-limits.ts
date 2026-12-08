exports.up = async function (DB) {
	await DB`
		CREATE TABLE api_rate_limit (
			scope TEXT NOT NULL,
			client_ip INET NOT NULL,
			attempts INTEGER NOT NULL CHECK (attempts > 0),
			expires_at TIMESTAMPTZ NOT NULL,
			PRIMARY KEY (scope, client_ip)
		);
	`
	await DB`
		CREATE INDEX api_rate_limit_expires_at_idx ON api_rate_limit (expires_at);
	`
}
