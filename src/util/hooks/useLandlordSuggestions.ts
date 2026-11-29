import { useEffect, useState } from 'react'
import { useDebounce } from './useDebounce'
import type { LandlordSuggestion } from '@/lib/review/landlords'

const emptySuggestions: LandlordSuggestion[] = []

export const useLandlordSuggestions = (landlord: string) => {
	const query = landlord.trim()
	const debouncedQuery = useDebounce(query, 500)
	const [result, setResult] = useState<{
		query: string
		suggestions: LandlordSuggestion[] | null
	} | null>(null)

	useEffect(() => {
		if (!debouncedQuery) return

		const controller = new AbortController()
		const fetchSuggestions = async () => {
			try {
				const response = await fetch('/api/review/get-landlord-suggestions', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({ input: debouncedQuery }),
					signal: controller.signal,
				})
				if (!response.ok) throw new Error('Landlord suggestions request failed')

				const suggestions = (await response.json()) as LandlordSuggestion[]
				if (!controller.signal.aborted) {
					setResult({ query: debouncedQuery, suggestions })
				}
			} catch {
				if (!controller.signal.aborted) {
					console.error('Unable to load landlord suggestions')
					setResult({ query: debouncedQuery, suggestions: null })
				}
			}
		}
		void fetchSuggestions()

		return () => controller.abort()
	}, [debouncedQuery])

	const currentResult =
		query === debouncedQuery && result?.query === query ? result : null
	return {
		isSearching: Boolean(query && !currentResult),
		landlordSuggestions: currentResult?.suggestions ?? emptySuggestions,
		hasCompletedSearch: currentResult?.suggestions != null,
	}
}
