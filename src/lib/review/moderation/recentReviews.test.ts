import sql from '@/lib/db'
import { checkForLandlordSpam } from './recentReviews'

jest.mock('@/lib/db', () => ({ __esModule: true, default: jest.fn() }))

const query = sql as unknown as jest.Mock

describe('checkForLandlordSpam', () => {
	beforeEach(() => query.mockReset())

	it('blocks five matching names among recent reviews regardless of casing', async () => {
		query.mockResolvedValue(
			[null, 'Owner', ' OWNER ', 'owner', 'Other', 'Owner', 'owner'].map(
				(landlord) => ({ landlord }),
			),
		)

		await expect(checkForLandlordSpam('Owner', 'CA')).resolves.toBe(true)
	})

	it('blocks two consecutive reviews for the same landlord', async () => {
		query.mockResolvedValue([{ landlord: 'Owner' }, { landlord: 'OWNER' }])

		await expect(checkForLandlordSpam('owner', 'CA')).resolves.toBe(true)
	})

	it('allows a landlord with fewer than five nonconsecutive reviews', async () => {
		query.mockResolvedValue(
			['Owner', 'Other', 'owner', 'Owner', 'owner'].map((landlord) => ({
				landlord,
			})),
		)

		await expect(checkForLandlordSpam('owner', 'CA')).resolves.toBe(false)
	})

	it('queries recent activity for the submission country', async () => {
		query.mockResolvedValue([])

		await expect(checkForLandlordSpam('Owner', 'GB')).resolves.toBe(false)

		const [statement, country, hours] = query.mock.calls[0] as [
			TemplateStringsArray,
			string,
			number,
		]
		expect(statement.join('?')).toMatch(
			/WHERE country_code = \?\s+AND created_at >=/,
		)
		expect(country).toBe('GB')
		expect(hours).toBe(24)
	})
})
