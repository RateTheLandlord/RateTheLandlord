/** @jest-environment jsdom */
import { render } from '@/test-utils'
import { axe } from 'jest-axe'
import { ReviewModerationNotice } from './ReviewModerationNotice'

it('renders the review moderation notice without a11y violations', async () => {
	const { container } = render(<ReviewModerationNotice />)
	expect(await axe(container)).toHaveNoViolations()
})
