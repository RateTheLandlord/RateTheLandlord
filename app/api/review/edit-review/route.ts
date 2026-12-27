import { auth0 } from '@/lib/auth0'
import { restoreReview } from '@/lib/review/mutations/adminDeleteReview'
import { updateReview } from '@/lib/review/mutations/adminUpdateReview'
import {
	Message,
	type UserUpdateReviewResponse,
} from '@/lib/review/types/Responses'
import { handleCorsPreflight, withCors } from '@/util/routeHandlerCors'
import { parseJsonObject } from '@/util/parseJsonObject'
import { getAdminRouteAuth } from '@/util/routeHandlerAdmin'
import type { Review } from '@/util/interfaces/Interfaces'
import { NextResponse } from 'next/server'

const methodNotAllowed = auth0.withApiAuthRequired((request: Request) =>
	withCors(
		request,
		Response.json(
			{ error: 'METHOD_NOT_ALLOWED' },
			{ status: 405, headers: { Allow: 'POST' } },
		),
	),
)

export const GET = methodNotAllowed
export const PUT = methodNotAllowed
export const PATCH = methodNotAllowed
export const DELETE = methodNotAllowed

export const OPTIONS = auth0.withApiAuthRequired((request: Request) =>
	handleCorsPreflight(request)!,
)

export const POST = auth0.withApiAuthRequired(async (request: Request) => {
	const authResponse = new NextResponse()
	try {
		const {
			response: adminResponse,
			authorized,
			adminId,
		} = await getAdminRouteAuth()
		if (!authorized) {
			return withCors(
				request,
				NextResponse.json(
					{ error: 'FORBIDDEN' },
					{ status: 403, headers: adminResponse.headers },
				),
			)
		}

		const body = await parseJsonObject(request)
		if (!body) {
			return withCors(
				request,
				NextResponse.json(
					{ error: 'INVALID_REQUEST_BODY' },
					{ status: 400, headers: authResponse.headers },
				),
			)
		}

		const reviewId = body.id
		if (
			typeof reviewId !== 'number' ||
			!Number.isSafeInteger(reviewId) ||
			reviewId <= 0
		) {
			return withCors(
				request,
				NextResponse.json(
					{ error: 'INVALID_REQUEST_BODY' },
					{ status: 400, headers: authResponse.headers },
				),
			)
		}

		let saved: boolean
		if (body.action === 'restore') {
			const { delete_date, restore_reason } = body
			if (
				typeof delete_date !== 'string' ||
				!delete_date.trim() ||
				delete_date.includes('\0') ||
				(restore_reason !== null &&
					(typeof restore_reason !== 'string' || restore_reason.includes('\0')))
			) {
				return withCors(
					request,
					NextResponse.json({ error: 'INVALID_REQUEST_BODY' }, { status: 400 }),
				)
			}
			saved = await restoreReview(
				reviewId,
				delete_date,
				restore_reason,
				adminId || 'Admin',
			)
		} else {
			saved = await updateReview(reviewId, body as unknown as Review)
		}
		const result: UserUpdateReviewResponse = {
			success: saved,
			message: saved ? Message.SUCCESS : Message.NOT_FOUND,
		}
		return withCors(
			request,
			NextResponse.json(result, {
				status: saved ? 200 : 404,
				headers: authResponse.headers,
			}),
		)
	} catch (error) {
		console.error('Failed to edit review:', error)
		return withCors(
			request,
			NextResponse.json(
				{ error: 'INTERNAL_SERVER_ERROR' },
				{ status: 500, headers: authResponse.headers },
			),
		)
	}
})
