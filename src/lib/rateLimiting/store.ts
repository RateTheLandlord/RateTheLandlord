import sql from '@/lib/db'

export async function consumeRateLimit(
	scope: string,
	clientIp: string,
	limit: number,
	windowSeconds: number,
): Promise<boolean> {
	const rows = await sql`
		INSERT INTO api_rate_limit (scope, client_ip, attempts, expires_at)
		VALUES (${scope}, ${clientIp}::inet, 1,
			statement_timestamp() + ${windowSeconds} * INTERVAL '1 second')
		ON CONFLICT (scope, client_ip) DO UPDATE SET
			attempts = CASE
				WHEN api_rate_limit.expires_at <= statement_timestamp() THEN 1
				ELSE api_rate_limit.attempts + 1
			END,
			expires_at = CASE
				WHEN api_rate_limit.expires_at <= statement_timestamp() THEN EXCLUDED.expires_at
				ELSE api_rate_limit.expires_at
			END
		WHERE api_rate_limit.expires_at <= statement_timestamp()
			OR api_rate_limit.attempts < ${limit}
		RETURNING attempts
	`
	return rows.length > 0
}

export async function deleteExpiredRateLimits(): Promise<void> {
	await sql`
		DELETE FROM api_rate_limit AS counter
		USING (
			SELECT scope, client_ip
			FROM api_rate_limit
			WHERE expires_at <= statement_timestamp()
			ORDER BY expires_at
			LIMIT 1000
			FOR UPDATE SKIP LOCKED
		) AS expired
		WHERE counter.scope = expired.scope AND counter.client_ip = expired.client_ip
	`
}
