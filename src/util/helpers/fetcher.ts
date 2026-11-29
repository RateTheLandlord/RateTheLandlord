export const fetcher = (url: string) => fetch(url).then((r) => r.json())

export class FetchResponseError extends Error {
	constructor(readonly status: number) {
		super(`Request failed with status ${status}`)
	}
}

export const fetchWithBody = <T, R>([url, body]: [string, T]): Promise<R> => {
	return fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	}).then((res) => {
		if (!res.ok) {
			throw new FetchResponseError(res.status)
		}
		return res.json()
	})
}
