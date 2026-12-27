import sql from '@/lib/db'
import { NextRequest } from 'next/server'
import { GET } from './route'
import { POST as edit } from '@/app/api/review/edit-review/route'

const mockSession = jest.fn<Promise<unknown>, []>()
jest.mock('@/lib/auth0', () => ({
	auth0: {
		withApiAuthRequired: (handler: unknown) => handler,
		getSession: () => mockSession(),
	},
}))
jest.mock('@/lib/db', () => jest.fn())
const query = sql as unknown as jest.Mock<
	Promise<unknown>,
	[TemplateStringsArray, ...unknown[]]
>

const record = {
	id: 8,
	landlord: 'Example',
	review: 'Review',
	admin_approved: true,
	delete_date: '2027-01-01',
	delete_reason: 'Delete',
	restore_reason: null,
	restored_by: ['Previous moderator'],
}

beforeEach(() => {
	jest.resetAllMocks()
	mockSession.mockResolvedValue({
		user: { role: 'ADMIN', admin_id: 'Moderator' },
	})
})

async function list() {
	const response = await GET(
		new NextRequest('http://localhost/api/admin/get-deleted'),
		{},
	)
	if (!(response instanceof Response)) throw new Error('Missing response')
	return response
}

it.each([null, { user: { role: 'USER' } }])(
	'denies non-admin sessions before reading deleted reviews',
	async (session) => {
		mockSession.mockResolvedValue(session)
		expect((await list()).status).toBe(401)
		expect(query).not.toHaveBeenCalled()
	},
)

it('selects exactly the moderation fields and prevents caching the response', async () => {
	const row = {
		...record,
		user_code: 'private',
		number_user_attempts: 3,
		last_user_attempt: 'today',
		has_user_code: true,
	}
	query.mockImplementation(([statement]) => {
		const fields =
			/SELECT\s+([\s\S]+?)\s+FROM review\s+WHERE delete_date IS NOT NULL/
				.exec(statement)?.[1]
				.split(',')
				.map((name) => name.trim()) ?? []
		expect([...fields].sort()).toEqual(Object.keys(record).sort())
		return Promise.resolve([
			Object.fromEntries(
				Object.entries(row).filter(([key]) => fields.includes(key)),
			),
		])
	})
	const res = await list()
	expect(res.status).toBe(200)
	expect(res.headers.get('Cache-Control')).toBe('private, no-store')
	await expect(res.json()).resolves.toEqual([record])
})

async function restore(fields: Record<string, unknown> = {}) {
	const response = await edit(
		new NextRequest('http://localhost/api/review/edit-review', {
			method: 'POST',
			body: JSON.stringify({
				action: 'restore',
				id: record.id,
				delete_date: record.delete_date,
				restore_reason: 'Verified',
				...fields,
			}),
		}),
		{},
	)
	if (!(response instanceof Response)) throw new Error('Missing response')
	return response
}

it('updates only restoration metadata, using the signed-in moderator and matching deletion', async () => {
	query.mockResolvedValue({ count: 1 })
	expect(
		(await restore({ restored_by: ['fake'], review: 'overwrite' })).status,
	).toBe(200)
	const [strings, ...values] = query.mock.calls[0]
	expect(strings.join('?')).toContain('WHERE id = ? AND delete_date = ?')
	expect(strings.join('?')).toContain('array_prepend')
	expect(values).toEqual([
		expect.any(String),
		'Verified',
		expect.stringMatching(/^Moderator on /),
		record.id,
		record.delete_date,
	])
})

it('returns 404 if the deletion has changed', async () => {
	query.mockResolvedValue({ count: 0 })
	expect((await restore()).status).toBe(404)
})

it('rejects invalid or unauthorized restores before updating', async () => {
	expect((await restore({ delete_date: null })).status).toBe(400)
	expect((await restore({ restore_reason: {} })).status).toBe(400)
	mockSession.mockResolvedValue({ user: { role: 'USER' } })
	expect((await restore()).status).toBe(403)
	expect(query).not.toHaveBeenCalled()
})
