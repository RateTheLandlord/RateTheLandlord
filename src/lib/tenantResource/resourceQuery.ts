const MAX_PAGE = 10_000
const MAX_PAGE_SIZE = 100

function positiveInteger(value: unknown, fallback: number): number | null {
	if (value === undefined) return fallback
	const number =
		typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value
	return typeof number === 'number' &&
		Number.isSafeInteger(number) &&
		number > 0
		? number
		: null
}

function isFilter(value: unknown): value is string | undefined {
	return (
		value === undefined || (typeof value === 'string' && !value.includes('\0'))
	)
}

export function parseResourceQuery(value: unknown) {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return null
	const params = value as Record<string, unknown>
	const page = positiveInteger(params.page, 1)
	const requestedLimit = positiveInteger(params.limit, 25)
	const { search, sort, state, country, city } = params
	if (
		page === null ||
		page > MAX_PAGE ||
		requestedLimit === null ||
		!isFilter(search) ||
		!isFilter(sort) ||
		!isFilter(state) ||
		!isFilter(country) ||
		!isFilter(city)
	)
		return null

	const limit = Math.min(requestedLimit, MAX_PAGE_SIZE)
	return {
		search,
		sort,
		state,
		country,
		city,
		limit,
		offset: (page - 1) * limit,
	}
}
