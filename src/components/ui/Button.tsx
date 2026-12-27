import { classNames } from '@/util/helpers/helperFunctions'
import { type JSX } from 'react'
import Spinner from './Spinner'

interface IProps {
	children: string
	disabled?: boolean
	loading?: boolean
	type?: 'submit' | 'button'
	onClick?: () => void
	size?: 'small' | 'medium' | 'large'
	label?: string
	testid?: string
}

function Button({
	children,
	disabled = false,
	loading = false,
	type = 'submit',
	onClick,
	size = 'small',
	label = 'Submit Button',
	testid = 'submit-button-1',
}: IProps): JSX.Element {
	return (
		<button
			aria-label={label}
			onClick={onClick}
			type={type}
			aria-busy={loading || undefined}
			className={classNames(
				'focus:ring-primary inline-flex justify-center rounded-md border border-transparent shadow-sm focus:ring-2 focus:ring-offset-2 focus:outline-none',
				disabled || loading
					? 'bg-primary/5 text-primary cursor-not-allowed'
					: 'bg-primary hover:bg-primary-hover cursor-pointer text-white',
				size === 'small' ? 'px-4 py-2 text-sm' : '',
				size === 'medium' ? 'text-2xl' : '',
				size === 'large' ? 'px-8 py-4 text-3xl' : '',
			)}
			disabled={disabled || loading}
			data-testid={testid}
		>
			{loading ? <Spinner height='h-5' width='w-5' /> : children}
		</button>
	)
}

export default Button
