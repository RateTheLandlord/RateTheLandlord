import { useState, useRef, useEffect, useCallback } from 'react'

interface Page<T> {
	items: T[]
	total: number
}

interface UseInfiniteScrollProps<T, Q> {
	fetchData: (params: Q & { page: number }) => Promise<Page<T>>
	queryParams: Q
	initialData?: Page<T>
	offset?: number
	onFirstPage?: (search: string, resultCount: number | undefined) => void
}

interface Pagination<Q> {
	key: string
	params: Q
	next: number
	loaded: number
	status: 'ready' | 'loading' | 'failed' | 'done'
}

export default function useInfiniteScroll<T, Q extends { search: string }>({
	fetchData,
	queryParams,
	initialData,
	offset = 100,
	onFirstPage,
}: UseInfiniteScrollProps<T, Q>) {
	const [items, setItems] = useState<T[]>(initialData?.items ?? [])
	const [isLoading, setIsLoading] = useState(!initialData)
	const [failed, setFailed] = useState(false)
	const current = useRef<Pagination<Q> | null>(null)

	const loadPage = useCallback(
		async (retry = false) => {
			const cursor = current.current
			if (!cursor || cursor.status !== (retry ? 'failed' : 'ready')) return

			// Reserve the page synchronously, even for scroll events in the same frame.
			cursor.status = 'loading'
			setIsLoading(true)
			setFailed(false)
			try {
				const page = await fetchData({ ...cursor.params, page: cursor.next })
				if (current.current !== cursor) return
				if (cursor.next === 1) onFirstPage?.(cursor.params.search, page.total)
				cursor.loaded += page.items.length
				cursor.next++
				cursor.status =
					page.items.length && cursor.loaded < page.total ? 'ready' : 'done'
				setItems((previous) => [...previous, ...page.items])
			} catch {
				if (current.current !== cursor) return
				cursor.status = 'failed'
				setFailed(true)
				if (cursor.next === 1) onFirstPage?.(cursor.params.search, undefined)
			} finally {
				if (current.current === cursor) setIsLoading(false)
			}
		},
		[fetchData, onFirstPage],
	)

	useEffect(() => {
		const key = JSON.stringify(queryParams)
		if (current.current?.key === key) return
		// The server page only seeds the first query. Every filter change gets
		// a new cursor so a late response cannot update a newer result set.
		const seed = current.current === null ? initialData : undefined
		current.current = {
			key,
			params: queryParams,
			next: seed ? 2 : 1,
			loaded: seed?.items.length ?? 0,
			status: seed && seed.items.length >= seed.total ? 'done' : 'ready',
		}
		if (!seed) {
			setItems([])
			void loadPage()
		}
	}, [queryParams, initialData, loadPage])

	useEffect(() => {
		const handleScroll = () => {
			if (
				window.innerHeight + window.scrollY >=
				document.documentElement.scrollHeight - offset
			) {
				void loadPage()
			}
		}
		window.addEventListener('scroll', handleScroll, { passive: true })
		return () => window.removeEventListener('scroll', handleScroll)
	}, [loadPage, offset])

	return { items, isLoading, failed, retry: () => void loadPage(true) }
}
