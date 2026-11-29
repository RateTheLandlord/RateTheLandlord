import type { Review, UserUpdatedReview } from '@/util/interfaces/Interfaces'
import {
	postcodeValidator,
	postcodeValidatorExistsForCountry,
} from 'postcode-validator'

export const REVIEW_TEXT_LIMIT = 1000

export type ReviewSubmission = UserUpdatedReview &
	Pick<Review, 'country_code' | 'city' | 'state' | 'zip'>

function isLocationText(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		value.trim().length > 0 &&
		value.trim().length <= 150 &&
		!value.includes('\0')
	)
}

function isRating(value: unknown): value is number {
	return (
		typeof value === 'number' &&
		Number.isFinite(value) &&
		value >= 1 &&
		value <= 5
	)
}

export function parseReviewSubmission(value: unknown): ReviewSubmission | null {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return null
	}

	const fields = value as Record<string, unknown>
	const { landlord, country_code, city, state, zip, review, rent } = fields
	const ratings = [
		fields.repair,
		fields.health,
		fields.stability,
		fields.privacy,
		fields.respect,
	]
	if (
		!isLocationText(landlord) ||
		!isLocationText(city) ||
		!isLocationText(state) ||
		typeof country_code !== 'string' ||
		!/^[A-Za-z]{2}$/.test(country_code.trim()) ||
		typeof zip !== 'string' ||
		zip.trim().length > 50 ||
		typeof review !== 'string' ||
		review.trim().length > REVIEW_TEXT_LIMIT ||
		review.includes('\0') ||
		!ratings.every(isRating) ||
		(rent != null &&
			(typeof rent !== 'number' || !Number.isFinite(rent) || rent < 0))
	) {
		return null
	}

	const countryCode = country_code.trim().toUpperCase()
	const postalCode = zip.trim().toUpperCase()
	if (
		!postcodeValidatorExistsForCountry(countryCode) ||
		(!(countryCode === 'IE' && postalCode === '') &&
			!postcodeValidator(postalCode, countryCode))
	) {
		return null
	}

	const [repair, health, stability, privacy, respect] = ratings
	return {
		landlord: landlord.trim().toLocaleUpperCase(),
		country_code: countryCode,
		city: city.trim().toLocaleUpperCase(),
		state: state.trim().toLocaleUpperCase(),
		zip: postalCode.replace(/\s/g, ''),
		review: review.trim(),
		repair,
		health,
		stability,
		privacy,
		respect,
		rent: rent || null,
	}
}
