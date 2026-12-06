import { verifyToken } from '@/lib/captcha/verifyToken'
import type { TransactionSql } from 'postgres'
import { REVIEW_CODE_RETRY_ACTION } from '../reviewCodeRecovery'
import { Message } from '../types/Responses'
import { checkUserCode } from '../userCodes'
import { authorizeReviewCode } from './authorizeReviewCode'

jest.mock('@/lib/captcha/verifyToken', () => ({ verifyToken: jest.fn() }))
jest.mock('../userCodes', () => ({ checkUserCode: jest.fn() }))
jest.mock('@/lib/db', () => ({
	begin: (run: (query: TransactionSql) => Promise<unknown>) => mockBegin(run),
}))

const mockBegin = jest.fn<
	Promise<unknown>,
	[(query: TransactionSql) => Promise<unknown>]
>()
const transactionQuery = jest.fn()
const lockedReview = {
	user_code: 'stored-hash',
	number_user_attempts: 3,
	within_attempt_window: true,
}

beforeEach(() => {
	jest.resetAllMocks()
	mockBegin.mockImplementation((run) =>
		run(transactionQuery as unknown as TransactionSql),
	)
	transactionQuery.mockResolvedValue([lockedReview])
})

it('accepts an existing code in the regular attempt window', async () => {
	transactionQuery.mockResolvedValue([
		{ ...lockedReview, within_attempt_window: false },
	])
	jest.mocked(checkUserCode).mockResolvedValue(true)

	await expect(authorizeReviewCode(7, 'review-code')).resolves.toEqual({
		success: true,
		codeHash: 'stored-hash',
	})
	expect(verifyToken).not.toHaveBeenCalled()
})

it('requires a verified retry before checking the locked review code', async () => {
	await expect(authorizeReviewCode(7, 'review-code')).resolves.toEqual({
		success: false,
		message: Message.RATE_LIMIT,
	})
	expect(checkUserCode).not.toHaveBeenCalled()
})

it('lets the code holder proceed after verification when the review has earlier failed attempts', async () => {
	jest.mocked(verifyToken).mockResolvedValue(true)
	jest.mocked(checkUserCode).mockResolvedValue(true)

	await expect(
		authorizeReviewCode(7, 'review-code', 'verified-token'),
	).resolves.toEqual({
		success: true,
		codeHash: 'stored-hash',
	})
	expect(verifyToken).toHaveBeenCalledWith('verified-token', {
		action: REVIEW_CODE_RETRY_ACTION,
		minimumScore: 0.5,
	})
	expect(checkUserCode).toHaveBeenCalledWith('review-code', 'stored-hash')
})

it('preserves the verification requirement when the challenge fails', async () => {
	jest.mocked(verifyToken).mockResolvedValue(false)

	await expect(
		authorizeReviewCode(7, 'review-code', 'rejected-token'),
	).resolves.toEqual({
		success: false,
		message: Message.VERIFICATION_FAILED,
	})
	expect(checkUserCode).not.toHaveBeenCalled()
})

it('checks the code after verification and preserves the existing retry window', async () => {
	jest.mocked(verifyToken).mockResolvedValue(true)
	jest.mocked(checkUserCode).mockResolvedValue(false)

	await expect(
		authorizeReviewCode(7, 'incorrect-code', 'verified-token'),
	).resolves.toEqual({
		success: false,
		message: Message.INCORRECT,
	})
	expect(transactionQuery).toHaveBeenCalledTimes(2)
})
