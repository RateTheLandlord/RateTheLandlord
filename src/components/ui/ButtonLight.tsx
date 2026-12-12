import { classNames } from '@/util/helpers/helperFunctions'
import { type JSX } from 'react'

interface IProps {
	children: string | JSX.Element
	onClick?: () => void
	label?: string
	type?: 'reset' | 'submit' | 'button' | undefined
	testid?: string
	variant?: 'outlined' | 'text'
	className?: string
}
function ButtonLight({
	children,
	onClick,
	type = 'reset',
	label = type === 'button' ? undefined : 'Reset Button',
	testid = type === 'button' ? undefined : 'light-button',
	variant = 'outlined',
	className = '',
}: IProps): JSX.Element {
	return (
		<button
			type={type}
			aria-label={label}
			onClick={onClick}
			className={classNames(
				'cursor-pointer',
				variant === 'outlined'
					? 'rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 shadow-sm hover:bg-gray-50 focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:outline-none'
					: '',
				className,
			)}
			data-testid={testid}
		>
			{children}
		</button>
	)
}

export default ButtonLight
