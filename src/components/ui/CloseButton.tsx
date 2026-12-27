import { XMarkIcon } from '@heroicons/react/24/outline'

interface CloseButtonProps {
	label: string
	onClick: () => void
}

export default function CloseButton({ label, onClick }: CloseButtonProps) {
	return (
		<button
			type='button'
			data-autofocus
			aria-label={label}
			onClick={onClick}
			className='focus-visible:ring-primary -mr-2 flex size-11 cursor-pointer items-center justify-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:ring-2'
		>
			<XMarkIcon className='size-6' aria-hidden='true' />
		</button>
	)
}
