import sql from '@/lib/db'
import { checkForLandlordSpam } from './recentReviews'

jest.mock('@/lib/db', () => ({ __esModule: true, default: jest.fn() }))

const query = sql as unknown as jest.Mock

describe('checkForLandlordSpam', () => {
	it('blocks five matching names among recent reviews regardless of casing', async () => {
		query.mockResolvedValue(
			[null, 'Owner', ' OWNER ', 'owner', 'Other', 'Owner', 'owner'].map(
				(landlord) => ({ landlord }),
			),
		)

		await expect(checkForLandlordSpam('Owner')).resolves.toBe(true)
	})

	it('blocks two consecutive reviews for the same landlord', async () => {
		query.mockResolvedValue([{ landlord: 'Owner' }, { landlord: 'OWNER' }])

		await expect(checkForLandlordSpam('owner')).resolves.toBe(true)
	})

	it('allows a landlord with fewer than five nonconsecutive reviews', async () => {
		query.mockResolvedValue(
			['Owner', 'Other', 'owner', 'Owner', 'owner'].map((landlord) => ({
				landlord,
			})),
		)

		await expect(checkForLandlordSpam('owner')).resolves.toBe(false)
	})
})
